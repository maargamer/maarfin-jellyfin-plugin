using System.Runtime.Loader;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Maarfin;

// Server-side branding through the File Transformation plugin (IAmParadox27/jellyfin-plugin-file-transformation).
// It rewrites jellyfin-web's index.html as it is served, so the Maarfin logo is there before any script runs.
internal static class WebBranding
{
    internal static readonly object Gate = new();
    private static readonly Guid IndexId = new("be917e92-5468-462d-947b-9a9fa488bdd2");
    private static Type? Interface => AssemblyLoadContext.All.SelectMany(c => c.Assemblies)
        .FirstOrDefault(a => a.GetName().Name == "Jellyfin.Plugin.FileTransformation")
        ?.GetType("Jellyfin.Plugin.FileTransformation.PluginInterface");

    internal static bool Available => Interface?.GetMethod("RegisterTransformation") != null;

    internal static bool Register()
    {
        var register = Interface?.GetMethod("RegisterTransformation");
        if (register == null) return false;
        var json = JsonSerializer.Serialize(new {
            id = IndexId, fileNamePattern = "index.html",
            callbackAssembly = typeof(LogoPatch).Assembly.FullName,
            callbackClass = typeof(LogoPatch).FullName,
            callbackMethod = nameof(LogoPatch.IndexHtml)
        });
        // Use the transformation plugin's own JObject type across Jellyfin plugin load contexts.
        var payloadType = register.GetParameters().Single().ParameterType;
        var payload = payloadType.GetMethod("Parse", new[] { typeof(string) })?.Invoke(null, [json]);
        if (payload == null) return false;
        register.Invoke(null, [payload]);
        return true;
    }

    internal static void Remove() => Interface?.GetMethod("RemoveTransformation")?.Invoke(null, [IndexId]);
}

public sealed class LogoPatchPayload
{
    [JsonPropertyName("contents")]
    public string? Contents { get; set; }
}

public static class LogoPatch
{
    private const string Marker = "<!-- Maarfin logo -->";

    // Relative to /web/, so a Jellyfin base URL keeps working.
    private const string Block = Marker + """
<link rel="icon" type="image/png" href="../Maarfin/BrandIcon">
<link rel="apple-touch-icon" href="../Maarfin/BrandIcon">
<style id="maarfin-logo">
html img.logoScreenSaverImage {
  content:url("../Maarfin/Wordmark") !important;
  width:min(72vw,414px) !important;height:auto !important;
  margin-left:max(-36vw,-207px) !important;margin-top:max(-10.44vw,-60px) !important;
  object-fit:contain;filter:brightness(1.35);
}
html :is(.splashLogo,.adminDrawerLogo,.MuiAppBar-root,.skinHeader) img:is([src*="banner-dark"],[src*="banner-light"]) {
  content:url("../Maarfin/Wordmark") !important;object-fit:contain;filter:brightness(1.35);
}

header.MuiAppBar-root img[src*="icon-transparent"]{content:url("../Maarfin/Wordmark");width:auto!important;height:1.9em!important;max-width:9.5em!important;max-height:none!important;object-fit:contain}
.skinHeader .pageTitleWithDefaultLogo{background-image:url("../Maarfin/Wordmark")!important;background-size:contain!important;background-repeat:no-repeat!important;width:6em!important;max-width:29vw}
.splashLogo{background-image:url("../Maarfin/Wordmark")!important;background-size:contain!important;background-repeat:no-repeat!important}
.adminDrawerLogo img,.dashboardDocument :is(.MuiDrawer-paper,.dashboard-appBar) img[alt="Jellyfin" i]{content:url("../Maarfin/Wordmark");width:138px;height:40px;object-fit:contain}
@media(max-width:420px){header.MuiAppBar-root img[src*="icon-transparent"]{height:1.6em!important;max-width:7.5em!important}}
/* Jellyfin 12: only the home button containing the server icon. */
html a.MuiButton-root:has(.MuiButton-startIcon img[src*="icon-transparent"]) {
  font-size:0!important;letter-spacing:0!important;padding:4px 10px!important;
  min-width:0!important;border-radius:12px;line-height:1!important;
}
html a.MuiButton-root:has(.MuiButton-startIcon img[src*="icon-transparent"]) .MuiButton-startIcon {
  margin:0!important;font-size:1rem!important;
}
html a.MuiButton-root .MuiButton-startIcon img[src*="icon-transparent"],
html .MuiDrawer-paper .MuiListItemIcon-root img[src*="icon-transparent"] {
  content:url("../Maarfin/Wordmark")!important;width:clamp(90px,13vw,144px)!important;
  height:auto!important;max-width:none!important;max-height:42px!important;
  object-fit:contain;filter:brightness(1.38);
}
html .MuiDrawer-paper .MuiListItemIcon-root:has(img[src*="icon-transparent"]) + .MuiListItemText-root .MuiListItemText-primary {
  display:none!important;
}
html .MuiDrawer-paper .MuiListItemIcon-root:has(img[src*="icon-transparent"]) {margin-inline-end:12px}
html .MuiDrawer-paper .MuiListItemIcon-root:has(img[src*="icon-transparent"]) + .MuiListItemText-root .MuiListItemText-secondary {font-size:.72rem;opacity:.78}
html a.MuiButton-root:has(.MuiButton-startIcon img[src*="icon-transparent"]):focus-visible {outline:2px solid #acbaff;outline-offset:2px}
@media(max-width:600px){
 html a.MuiButton-root .MuiButton-startIcon img[src*="icon-transparent"] {width:86px!important}
}
</style>
""";

    public static string IndexHtml(LogoPatchPayload payload)
    {
        var html = payload.Contents ?? "";
        if (html.Contains(Marker, StringComparison.Ordinal) || Plugin.Instance?.Configuration?.WebLogo == false) return html;
        // Drop jellyfin-web's own icons so browsers use the Maarfin one.
        html = Regex.Replace(html, "<link[^>]+rel=\"(?:shortcut )?icon\"[^>]*>|<link[^>]+rel=\"apple-touch-icon\"[^>]*>", "",
            RegexOptions.IgnoreCase, TimeSpan.FromSeconds(1));
        html = Regex.Replace(html, "<title>Jellyfin</title>", "<title>Maarfin</title>", RegexOptions.IgnoreCase, TimeSpan.FromSeconds(1));
        var head = html.IndexOf("</head>", StringComparison.OrdinalIgnoreCase);
        return head < 0 ? html : html.Insert(head, Block);
    }
}

internal sealed class WebBrandingStartup(ILogger<WebBrandingStartup> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        for (int attempt = 0; attempt < 6; attempt++)
        {
            await Task.Delay(TimeSpan.FromSeconds(5), token);
            lock (WebBranding.Gate)
            {
                if (!Plugin.Instance.Configuration.WebLogo) return;
                try { if (WebBranding.Register()) return; }
                catch (Exception ex) { log.LogWarning(ex, "Maarfin logo transformation registration failed"); }
            }
        }
        log.LogInformation("Install File Transformation to brand Jellyfin Web on the server.");
    }
}

[ApiController, Authorize(Policy = "RequiresElevation"), Route("Maarfin/WebLogo")]
public sealed class WebBrandingController : ControllerBase
{
    [HttpGet]
    public IActionResult Status() => Ok(new { available = WebBranding.Available, enabled = Plugin.Instance.Configuration.WebLogo });

    [HttpPost("{state}")]
    public IActionResult Set(string state)
    {
        if (state is not ("on" or "off")) return BadRequest();
        lock (WebBranding.Gate)
        {
            var plugin = Plugin.Instance;
            plugin.Configuration.WebLogo = state == "on";
            plugin.SaveConfiguration();
            if (state == "on" && !WebBranding.Register()) return StatusCode(503);
            if (state == "off") WebBranding.Remove();
            return Status();
        }
    }
}
