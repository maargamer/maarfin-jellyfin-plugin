using Jellyfin.Data;
using Jellyfin.Database.Implementations.Enums;
using MediaBrowser.Controller;
using MediaBrowser.Controller.Library;
using MediaBrowser.Controller.Plugins;
using MediaBrowser.Controller.Session;
using MediaBrowser.Model.Session;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Maarfin;

public sealed class Services : IPluginServiceRegistrator
{
    public void RegisterServices(IServiceCollection services, IServerApplicationHost host)
    {
        services.AddHostedService<StreamMonitor>();
        services.AddHostedService<ExpiryMonitor>();
        services.AddHostedService<InjectorStartup>();
        services.AddHostedService<WebBrandingStartup>();
    }
}

internal sealed class ExpiryMonitor(ILogger<ExpiryMonitor> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        await Task.Delay(1500, token);
        while (!token.IsCancellationRequested)
        {
            var delay = 10000;
            if (Plugin.Instance.Configuration.AutoSync)
            {
                try
                {
                    var result = await Memberships.Fetch("expiry", token);
                    delay = Math.Clamp(result["delay"], 250, 60000);
                }
                catch (Exception ex) when (!token.IsCancellationRequested)
                {
                    log.LogWarning(ex, "Maarfin could not check membership expiry");
                }
            }
            await Task.Delay(delay, token);
        }
    }
}

internal sealed class StreamMonitor(ISessionManager sessions, IUserManager users,
    ILogger<StreamMonitor> log) : BackgroundService
{
    private readonly Dictionary<string, long> _firstSeen = new();
    private long _sequence;

    protected override async Task ExecuteAsync(CancellationToken token)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(10));
        while (await timer.WaitForNextTickAsync(token))
        {
            if (!Plugin.Instance.Configuration.AutoSync) continue;
            try { await Check(token); }
            catch (Exception ex) when (!token.IsCancellationRequested)
            {
                log.LogWarning(ex, "Maarfin could not enforce playback limits");
            }
        }
    }

    private async Task Check(CancellationToken token)
    {
        var playing = sessions.Sessions.Where(s => s.NowPlayingItem != null &&
            s.PlayState?.IsPaused != true && s.UserId != Guid.Empty).ToArray();
        var ids = playing.Select(s => s.Id).ToHashSet();
        foreach (var id in _firstSeen.Keys.Where(id => !ids.Contains(id)).ToArray()) _firstSeen.Remove(id);
        foreach (var session in playing.OrderBy(s => s.LastActivityDate))
            _firstSeen.TryAdd(session.Id, ++_sequence);

        var groups = playing.GroupBy(s => s.UserId).ToArray();
        if (groups.Length == 0) return;
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token);
        timeout.CancelAfter(TimeSpan.FromSeconds(8));
        var limits = await Memberships.Fetch("limits", timeout.Token);
        foreach (var group in groups)
        {
            if (!limits.TryGetValue(group.Key.ToString("N"), out var cap) || cap < 0 ||
                users.GetUserById(group.Key)?.HasPermission(PermissionKind.IsAdministrator) != false) continue;
            var current = group.Where(s => s.NowPlayingItem != null && s.PlayState?.IsPaused != true)
                .OrderBy(s => _firstSeen[s.Id]).ToArray();
            foreach (var extra in current.Skip(cap))
            {
                await sessions.SendPlaystateCommand(null, extra.Id,
                    new PlaystateRequest { Command = PlaystateCommand.Stop }, timeout.Token);
            }
        }
    }
}
