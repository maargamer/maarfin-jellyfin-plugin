using System.Runtime.Loader;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Maarfin;

internal static class Injector
{
    internal static readonly object Gate = new();
    private const string ScriptId = "be917e92-5468-462d-947b-9a9fa488bdd1-web-theme";
    private static Type? Interface => AssemblyLoadContext.All.SelectMany(c => c.Assemblies)
        .FirstOrDefault(a => a.GetName().Name == "Jellyfin.Plugin.JavaScriptInjector")
        ?.GetType("Jellyfin.Plugin.JavaScriptInjector.PluginInterface");

    internal static bool Available => Interface?.GetMethod("RegisterScript") != null;
    internal static bool Valid(string name) => name is "midnight" or "lagoon" or "iris";

    internal static bool Register(string name)
    {
        if (!Valid(name)) return false;
        var register = Interface?.GetMethod("RegisterScript");
        if (register == null) return false;
        using var reader = new StreamReader(typeof(Injector).Assembly.GetManifestResourceStream("Maarfin.theme.js")!);
        var script = reader.ReadToEnd().Replace("const theme = 'midnight';", $"const theme = '{name}';");
        var plugin = Plugin.Instance;
        var json = JsonSerializer.Serialize(new {
            id = ScriptId, name = "Maarfin Web theme", script, enabled = true,
            requiresAuthentication = false, pluginId = plugin.Id.ToString(),
            pluginName = plugin.Name, pluginVersion = plugin.Version.ToString()
        });
        // Use the injector's own JObject type across Jellyfin plugin load contexts.
        var payloadType = register.GetParameters().Single().ParameterType;
        var payload = payloadType.GetMethod("Parse", new[] { typeof(string) })?.Invoke(null, [json]);
        return payload != null && register.Invoke(null, [payload]) is true;
    }

    internal static void Remove() => Interface?.GetMethod("UnregisterScript")?.Invoke(null, [ScriptId]);
}

internal sealed class InjectorStartup(ILogger<InjectorStartup> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        for (int attempt = 0; attempt < 6; attempt++)
        {
            await Task.Delay(TimeSpan.FromSeconds(5), token);
            lock (Injector.Gate)
            {
                var name = Plugin.Instance.Configuration.InjectorTheme;
                if (string.IsNullOrEmpty(name)) return;
                try { if (Injector.Register(name)) return; }
                catch (Exception ex) { log.LogWarning(ex, "Maarfin theme registration failed"); }
            }
        }
        log.LogWarning("Check that Jellyfin JavaScript Injector is installed and enabled.");
    }
}

[ApiController, Authorize(Policy = "RequiresElevation"), Route("Maarfin/Injector")]
public sealed class InjectorController : ControllerBase
{
    [HttpGet]
    public IActionResult Status() => Ok(new { available = Injector.Available, theme = Plugin.Instance.Configuration.InjectorTheme });

    [HttpPost("{name}")]
    public IActionResult SetTheme(string name)
    {
        if (name != "off" && !Injector.Valid(name)) return BadRequest();
        lock (Injector.Gate)
        {
            if (name == "off") Injector.Remove();
            else if (!Injector.Register(name)) return StatusCode(503);
            var plugin = Plugin.Instance;
            plugin.Configuration.InjectorTheme = name == "off" ? "" : name;
            plugin.SaveConfiguration();
            return Status();
        }
    }
}
