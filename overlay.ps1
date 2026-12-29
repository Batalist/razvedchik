# «Разведчик» © 2026 Malina Dmitry
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Свободно для некоммерческого использования, см. файл LICENSE.
# Плашка поверх игры и голосовые подсказки. Игру не трогает: это обычное окно Windows.
param([int]$Port = 8766)
$ErrorActionPreference = 'Stop'
$created = $false
$mutex = New-Object Threading.Mutex($true, "ExplorerHelperOverlay$Port", [ref]$created)
if (-not $created) { exit }

Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms, System.Drawing, System.Speech
Add-Type -Namespace Explorer -Name Win -MemberDefinition @'
[DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
[DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr h, int i, int v);
[DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
'@

$cfgPath = Join-Path $PSScriptRoot 'overlay.json'
$cfg = @{ left = 20; top = 240; voice = $true }
if (Test-Path $cfgPath) {
  try { (Get-Content $cfgPath -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $cfg[$_.Name] = $_.Value } } catch {}
}
function Save-Config { $cfg | ConvertTo-Json | Set-Content $cfgPath }

[xml]$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent" Topmost="True"
        ShowInTaskbar="False" ShowActivated="False" SizeToContent="WidthAndHeight" ResizeMode="NoResize">
  <Border Name="Box" Background="#B0000000" CornerRadius="6" Padding="12,8" BorderThickness="2" BorderBrush="Transparent">
    <TextBlock Name="Txt" Foreground="#FFFF9A2E" FontFamily="Segoe UI" FontSize="17" MaxWidth="420" TextWrapping="Wrap"/>
  </Border>
</Window>
'@
$win = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $xaml))
$txt = $win.FindName('Txt')
$box = $win.FindName('Box')
$win.Left = [double]$cfg.left
$win.Top = [double]$cfg.top
$txt.Text = 'Разведчик: подключение...'
$script:moving = $false

function Set-ClickThrough([bool]$on) {
  $h = (New-Object Windows.Interop.WindowInteropHelper $win).Handle
  $style = [Explorer.Win]::GetWindowLong($h, -20) -bor 0x80000 -bor 0x08000000 -bor 0x80
  if ($on) { $style = $style -bor 0x20 } else { $style = $style -band (-bnot 0x20) }
  [void][Explorer.Win]::SetWindowLong($h, -20, $style)
}
$win.Add_SourceInitialized({ Set-ClickThrough $true })
$win.Add_MouseLeftButtonDown({
  if ($script:moving) { $win.DragMove(); $cfg.left = $win.Left; $cfg.top = $win.Top; Save-Config }
})

$speech = New-Object System.Speech.Synthesis.SpeechSynthesizer
$ru = $speech.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -eq 'ru-RU' } | Select-Object -First 1
if ($ru) { $speech.SelectVoice($ru.VoiceInfo.Name) }
$speech.Rate = 1

# Нейроголос присылает готовые звуковые файлы, проигрываем их по очереди
$player = New-Object Windows.Media.MediaPlayer
$script:queue = New-Object Collections.Queue
$script:until = [DateTime]::MinValue
$script:volume = 1.0
$script:rate = 1.0
function Test-Talking { $speech.State -eq 'Speaking' -or [DateTime]::Now -lt $script:until }
function Stop-Voice {
  $speech.SpeakAsyncCancelAll()
  $script:queue.Clear()
  $player.Stop(); $player.Close()
  $script:until = [DateTime]::MinValue
}
function Step-Voice {
  if ($script:queue.Count -eq 0 -or (Test-Talking)) { return }
  $clip = $script:queue.Dequeue()
  $player.Open([Uri]$clip.file)
  $player.Volume = $script:volume
  $player.SpeedRatio = $script:rate
  $player.Play()
  $script:until = [DateTime]::Now.AddSeconds($clip.seconds / $script:rate + 0.3)
}

function Send-Setting($data) {
  $w = New-Object Net.WebClient
  $w.Headers.Add('Content-Type', 'application/json')
  $w.Headers.Add('Origin', "http://127.0.0.1:$Port")
  try { [void]$w.UploadString("http://127.0.0.1:$Port/settings", ($data | ConvertTo-Json -Compress)) } catch {}
  $w.Dispose()
}

$tray = New-Object System.Windows.Forms.NotifyIcon
$tray.Icon = [System.Drawing.SystemIcons]::Information
$tray.Text = 'Разведчик'
$menu = New-Object System.Windows.Forms.ContextMenuStrip
$move = $menu.Items.Add('Переместить плашку')
$move.Add_Click({
  $script:moving = -not $script:moving
  Set-ClickThrough (-not $script:moving)
  $move.Checked = $script:moving
  $box.BorderBrush = if ($script:moving) { [Windows.Media.Brushes]::White } else { [Windows.Media.Brushes]::Transparent }
})
$voiceItem = $menu.Items.Add('Голосовые подсказки')
$voiceItem.Checked = $true
$voiceItem.Add_Click({
  $voiceItem.Checked = -not $voiceItem.Checked
  if (-not $voiceItem.Checked) { Stop-Voice }
  Send-Setting @{ voice = $voiceItem.Checked }
})
$show = $menu.Items.Add('Показывать плашку')
$show.Checked = $true
$show.Add_Click({
  $show.Checked = -not $show.Checked
  $win.Visibility = if ($show.Checked) { 'Visible' } else { 'Hidden' }
  Send-Setting @{ overlay = $show.Checked }
})
$exit = $menu.Items.Add('Закрыть плашку и голос')
$exit.Add_Click({ $win.Close() })
$tray.ContextMenuStrip = $menu
$tray.Visible = $true

[xml]$pilotXaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent" Topmost="True"
        ShowInTaskbar="False" ShowActivated="False" SizeToContent="WidthAndHeight" ResizeMode="NoResize">
  <StackPanel Width="190">
    <Image Name="Face" Width="180" Height="180"/>
    <Border Background="#C0000000" CornerRadius="5" Padding="8,2" HorizontalAlignment="Center">
      <TextBlock Name="Say" Foreground="#FFFFFFFF" FontFamily="Segoe UI" FontSize="14"/>
    </Border>
  </StackPanel>
</Window>
'@
$pilot = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $pilotXaml))
$face = $pilot.FindName('Face'); $caption = $pilot.FindName('Say')
$pilot.Left = if ($cfg.pilotLeft -ne $null) { [double]$cfg.pilotLeft } else { [Windows.SystemParameters]::PrimaryScreenWidth - 210 }
$pilot.Top = if ($cfg.pilotTop -ne $null) { [double]$cfg.pilotTop } else { 90 }
function Set-PilotClickThrough([bool]$on) {
  $h = (New-Object Windows.Interop.WindowInteropHelper $pilot).Handle
  $style = [Explorer.Win]::GetWindowLong($h, -20) -bor 0x80000 -bor 0x08000000 -bor 0x80
  if ($on) { $style = $style -bor 0x20 } else { $style = $style -band (-bnot 0x20) }
  [void][Explorer.Win]::SetWindowLong($h, -20, $style)
}
$pilot.Add_SourceInitialized({ Set-PilotClickThrough (-not $script:moving) })
$pilot.Add_MouseLeftButtonDown({
  if ($script:moving) { $pilot.DragMove(); $cfg.pilotLeft = $pilot.Left; $cfg.pilotTop = $pilot.Top; Save-Config }
})
$move.Add_Click({ Set-PilotClickThrough (-not $script:moving) })
# Вторая плашка: сведения о захваченной цели
# у интересного места буквы плашки синие, название идёт со значком
[xml]$markXaml = $xaml.OuterXml
$ns = $markXaml.DocumentElement.NamespaceURI
$inner = $markXaml.DocumentElement.FirstChild
$stack = $markXaml.CreateElement('StackPanel', $ns)
$badge = $markXaml.CreateElement('Border', $ns)
foreach ($a in @{ Name = 'Badge'; Margin = '0,0,0,4'; Visibility = 'Collapsed' }.GetEnumerator()) { $badge.SetAttribute($a.Key, $a.Value) }
$head = $markXaml.CreateElement('TextBlock', $ns)
foreach ($a in @{ Name = 'Head'; Foreground = '#FF4D8DFF'; FontFamily = 'Segoe UI, Segoe UI Symbol'; FontWeight = 'SemiBold'; MaxWidth = '420'; TextWrapping = 'Wrap' }.GetEnumerator()) { $head.SetAttribute($a.Key, $a.Value) }
[void]$badge.AppendChild($head)
$body = $inner.FirstChild
[void]$inner.RemoveChild($body)
[void]$stack.AppendChild($badge); [void]$stack.AppendChild($body); [void]$inner.AppendChild($stack)
$mark = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $markXaml))
$markText = $mark.FindName('Txt'); $markBox = $mark.FindName('Box')
$markBadge = $mark.FindName('Badge'); $markHead = $mark.FindName('Head')
$markText.Foreground = [Windows.Media.Brushes]::White
$mark.Left = if ($cfg.markLeft -ne $null) { [double]$cfg.markLeft } else { [Windows.SystemParameters]::PrimaryScreenWidth - 460 }
$mark.Top = if ($cfg.markTop -ne $null) { [double]$cfg.markTop } else { 360 }
$brush = New-Object Windows.Media.BrushConverter
function Set-MarkClickThrough([bool]$on) {
  $h = (New-Object Windows.Interop.WindowInteropHelper $mark).Handle
  $style = [Explorer.Win]::GetWindowLong($h, -20) -bor 0x80000 -bor 0x08000000 -bor 0x80
  if ($on) { $style = $style -bor 0x20 } else { $style = $style -band (-bnot 0x20) }
  [void][Explorer.Win]::SetWindowLong($h, -20, $style)
}
$mark.Add_SourceInitialized({ Set-MarkClickThrough (-not $script:moving) })
$mark.Add_MouseLeftButtonDown({
  if ($script:moving) { $mark.DragMove(); $cfg.markLeft = $mark.Left; $cfg.markTop = $mark.Top; Save-Config }
})
$move.Add_Click({
  Set-MarkClickThrough (-not $script:moving)
  $markBox.BorderBrush = if ($script:moving) { [Windows.Media.Brushes]::White } else { [Windows.Media.Brushes]::Transparent }
})
$script:talk = ''
. (Join-Path $PSScriptRoot 'compass-overlay.ps1')
$script:avatar = $true
$script:frame = 0
$script:style = 0
# Кадры облика лежат листами 8 x 5 по 200 точек (их готовит navigator\avatar\render.js)
$script:sheets = @{}
function Get-Frame([int]$style, [string]$mode, [int]$n) {
  $key = "$style-$mode"
  if (-not $script:sheets.ContainsKey($key)) {
    $file = Join-Path $PSScriptRoot "navigator\avatar\sprites\$key.png"
    if (-not (Test-Path -LiteralPath $file)) { return $null }
    if (($script:sheets.Keys | Where-Object { $_ -notlike "$style-*" })) { $script:sheets.Clear() }   # в памяти только выбранный облик
    $img = New-Object Windows.Media.Imaging.BitmapImage
    $img.BeginInit(); $img.CacheOption = 'OnLoad'; $img.UriSource = [Uri]$file; $img.EndInit(); $img.Freeze()
    $script:sheets[$key] = @(0..39 | ForEach-Object {
      New-Object Windows.Media.Imaging.CroppedBitmap $img, (New-Object Windows.Int32Rect (($_ % 8) * 200), ([Math]::Floor($_ / 8) * 200), 200, 200)
    })
  }
  $script:sheets[$key][$n % 40]
}
$anim = New-Object Windows.Threading.DispatcherTimer
$anim.Interval = [TimeSpan]::FromMilliseconds(70)
$anim.Add_Tick({
  Step-Voice
  $speaking = Test-Talking
  $mode = if ($speaking) { 'speaking' } elseif ($script:talk -eq 'listening' -or $script:talk -eq 'thinking') { $script:talk } else { '' }
  $visible = $script:avatar -and ($mode -ne '' -or $script:moving)
  if (-not $visible) { if ($pilot.IsVisible) { $pilot.Hide() }; return }
  if (-not $pilot.IsVisible) { $pilot.Show() }
  $script:frame++
  $look = if ($mode -eq '') { 'listening' } else { $mode }
  $face.Source = Get-Frame $script:style $look $script:frame
  $caption.Text = switch ($mode) { 'speaking' { 'Штурман' } 'listening' { 'Слушаю…' } 'thinking' { 'Думаю…' } default { 'Перетащите меня' } }
})
$anim.Start()

$web = New-Object Net.WebClient
$web.Encoding = [Text.Encoding]::UTF8
$script:seq = -1
$script:reset = -1
$script:fails = 0
$timer = New-Object Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromSeconds(1.5)
$timer.Add_Tick({
  try {
    $o = $web.DownloadString("http://127.0.0.1:$Port/overlay?after=$($script:seq)&speaking=$([int](Test-Talking))") | ConvertFrom-Json
    $script:fails = 0
    $txt.Text = $o.lines -join "`n"
    $voiceItem.Checked = [bool]$o.voice
    $script:talk = [string]$o.talk
    $script:avatar = [bool]$o.avatar
    $script:style = [int]$o.style
    $show.Checked = [bool]$o.show
    $win.Visibility = if ($o.show) { 'Visible' } else { 'Hidden' }
    $txt.FontSize = [double]$o.size
    $alpha = [byte][Math]::Round(255 * $o.opacity / 100)
    $box.Background = New-Object Windows.Media.SolidColorBrush ([Windows.Media.Color]::FromArgb($alpha, 0, 0, 0))
    # плашка цели видна, пока есть цель; при перемещении показывается всегда
    $markText.Text = if ($o.target.Count) { $o.target -join "`n" } else { 'Плашка цели: перетащите меня' }
    $markText.FontSize = [double]$o.size
    $markHead.FontSize = [double]$o.size
    if ($o.mark -and $o.target.Count) {
      # название цели переезжает в верхний блок со значком
      $markHead.Text = (@("$($o.mark.icon) $($o.target[0])") + @($o.mark.rows)) -join "`n"
      $markText.Text = @($o.target | Select-Object -Skip 1) -join "`n"
      $markBadge.Visibility = 'Visible'
    } else { $markBadge.Visibility = 'Collapsed' }
    $st = if ($o.targetStyle) { $o.targetStyle } else { @{ color = '#ffffff'; poi = '#4d8dff'; bg = '#000000'; opacity = $o.opacity } }
    $bg = [Windows.Media.ColorConverter]::ConvertFromString($st.bg)
    $bg.A = [byte][Math]::Round(255 * $st.opacity / 100)
    $markBox.Background = New-Object Windows.Media.SolidColorBrush $bg
    $markHead.Foreground = $brush.ConvertFromString($st.poi)
    $markText.Foreground = if ($o.mark -and $o.target.Count) { $markHead.Foreground } else { $brush.ConvertFromString($st.color) }
    # без фона буквы отделяет от игры тёмная тень
    if ($st.opacity -lt 40) {
      if (-not $markText.Effect) { foreach ($t in $markText, $markHead) { $t.Effect = New-Object Windows.Media.Effects.DropShadowEffect -Property @{ BlurRadius = 4; ShadowDepth = 1; Color = [Windows.Media.Colors]::Black; Opacity = 1 } } }
    } else { $markText.Effect = $null; $markHead.Effect = $null }
    $markBox.BorderBrush = if ($script:moving) { [Windows.Media.Brushes]::White } elseif ($o.mark -and $st.opacity -gt 0) { $markHead.Foreground } else { [Windows.Media.Brushes]::Transparent }
    if ($o.targetShow -and ($o.target.Count -or $script:moving)) {
      if (-not $mark.IsVisible) { $mark.Show() }
      $mh = (New-Object Windows.Interop.WindowInteropHelper $mark).Handle
      [void][Explorer.Win]::SetWindowPos($mh, [IntPtr](-1), 0, 0, 0, 0, 0x13)
    } elseif ($mark.IsVisible) { $mark.Hide() }
    if ($script:reset -ge 0 -and $o.reset -ne $script:reset) {
      $win.Left = 20; $win.Top = 240; $cfg.left = 20; $cfg.top = 240
      $pilot.Left = [Windows.SystemParameters]::PrimaryScreenWidth - 210; $pilot.Top = 90; $cfg.pilotLeft = $pilot.Left; $cfg.pilotTop = 90
      $mark.Left = [Windows.SystemParameters]::PrimaryScreenWidth - 460; $mark.Top = 360; $cfg.markLeft = $mark.Left; $cfg.markTop = 360
      $cfg.compassX = $null; $cfg.compassY = $null; Set-CompassPlace; Save-Config
    }
    $script:reset = $o.reset
    if (-not $o.voice) { Stop-Voice }
    $script:volume = $o.volume / 100
    $script:rate = [double]$o.rate
    $speech.Rate = [int][Math]::Max(-10, [Math]::Min(10, [Math]::Round(($o.rate - 1) * 10) + 1))
    $speech.Volume = [int]$o.volume
    if ($o.cut) { Stop-Voice }
    foreach ($c in $o.play) { if ($c.file) { $script:queue.Enqueue($c) } else { [void]$speech.SpeakAsync($c.text) } }
    foreach ($s in $o.say) { [void]$speech.SpeakAsync($s) }
    $script:seq = $o.seq
    # Игра без рамки может перекрыть окно, поэтому поднимаем его заново.
    $h = (New-Object Windows.Interop.WindowInteropHelper $win).Handle
    [void][Explorer.Win]::SetWindowPos($h, [IntPtr](-1), 0, 0, 0, 0, 0x13)
  } catch {
    $script:fails++
    if ($script:fails -ge 3) { $win.Close() }   # программа закрыта
  }
})
$timer.Start()
# Не ShowDialog: скрытие такого окна завершало всю программу вместе с голосом.
$win.Add_Closed({ [Windows.Threading.Dispatcher]::CurrentDispatcher.InvokeShutdown() })
try { $win.Show(); [Windows.Threading.Dispatcher]::Run() } finally { $anim.Stop(); $compassTimer.Stop(); $compass.Close(); $pilot.Close(); $mark.Close(); $timer.Stop(); $player.Close(); $tray.Visible = $false; $tray.Dispose(); $speech.Dispose() }
