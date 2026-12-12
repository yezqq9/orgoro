# Abre orgoro en http://localhost:8765, para que Ollama acepte sus pedidos
# (rechaza las paginas abiertas directamente como archivo).
# Solo responde a este computador. Para cerrarlo, cierra la ventana.
param([switch]$SinNavegador)

# No cambies el puerto: el navegador guarda tu progreso segun la direccion.
$direccion = "http://localhost:8765/"
$carpeta = $PSScriptRoot + [IO.Path]::DirectorySeparatorChar
$tipos = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "text/javascript; charset=utf-8"
}

$servidor = New-Object System.Net.HttpListener
$servidor.Prefixes.Add($direccion)
try {
  $servidor.Start()
} catch {
  # lo mas probable es que ya este abierto en otra ventana
  Write-Host "No pude iniciar en $direccion ($($_.Exception.Message))"
  if (-not $SinNavegador) { Start-Process $direccion }
  Start-Sleep -Seconds 5
  exit 1
}

Write-Host "orgoro esta en $direccion"
Write-Host "Deja esta ventana abierta mientras estudias."
if (-not $SinNavegador) { Start-Process $direccion }

try {
  while ($true) {
    $espera = $servidor.GetContextAsync()
    while (-not $espera.Wait(500)) { } # espera por partes, para que Ctrl+C funcione
    $pedido = $espera.Result
    try {
      $nombre = [Uri]::UnescapeDataString($pedido.Request.Url.AbsolutePath).TrimStart("/")
      if ($nombre -eq "") { $nombre = "index.html" }
      $archivo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot $nombre))
      $tipo = $tipos[[IO.Path]::GetExtension($archivo)]
      # solo paginas, estilos y scripts que esten dentro de esta carpeta
      if ($tipo -and $archivo.StartsWith($carpeta) -and (Test-Path -LiteralPath $archivo -PathType Leaf)) {
        $bytes = [IO.File]::ReadAllBytes($archivo)
        $pedido.Response.ContentType = $tipo
        $pedido.Response.Headers.Add("Cache-Control", "no-cache")
        $pedido.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $pedido.Response.StatusCode = 404
      }
      $pedido.Response.Close()
    } catch {
      # si el navegador corta un pedido, se sigue con el siguiente
      $pedido.Response.Abort()
    }
  }
} finally {
  $servidor.Stop()
}
