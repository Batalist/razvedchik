# «Разведчик» © 2026 Malina Dmitry
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Свободно для некоммерческого использования, см. файл LICENSE.
# Компас к точке на планете посреди экрана. Подключается из overlay.ps1. Мышь проходит сквозь него.

# метки и буквы вращающейся шкалы
$rose = New-Object Text.StringBuilder
foreach ($i in 0..35) {
  $a = $i * 10
  $len = if ($a % 90 -eq 0) { 14 } elseif ($a % 30 -eq 0) { 10 } else { 5 }
  [void]$rose.Append("<Line X1='180' Y1='52' X2='180' Y2='$(52 + $len)' Stroke='#E6FFB45C' StrokeThickness='$(if ($a % 30 -eq 0) { 2 } else { 1 })'><Line.RenderTransform><RotateTransform Angle='$a' CenterX='180' CenterY='180'/></Line.RenderTransform></Line>")
}
$n = 0
foreach ($letter in 'С', 'В', 'Ю', 'З') {
  $color = if ($n -eq 0) { '#FFFFFFFF' } else { '#FFFFC27A' }
  [void]$rose.Append("<TextBlock Canvas.Left='160' Canvas.Top='70' Width='40' TextAlignment='Center' Text='$letter' FontFamily='Bahnschrift, Segoe UI' FontSize='17' FontWeight='Bold' Foreground='$color'><TextBlock.RenderTransform><RotateTransform Angle='$($n * 90)' CenterX='20' CenterY='110'/></TextBlock.RenderTransform></TextBlock>")
  $n++
}

[xml]$compassXaml = @"
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent" Topmost="True"
        ShowInTaskbar="False" ShowActivated="False" SizeToContent="WidthAndHeight" ResizeMode="NoResize">
  <Canvas Name="Root" Width="360" Height="450">
    <Canvas.LayoutTransform><ScaleTransform x:Name="Zoom"/></Canvas.LayoutTransform>
    <Canvas.Effect><DropShadowEffect BlurRadius="4" ShadowDepth="0" Color="#000000" Opacity="0.95"/></Canvas.Effect>
    <Ellipse Canvas.Left="30" Canvas.Top="30" Width="300" Height="300">
      <Ellipse.Fill><RadialGradientBrush>
        <GradientStop Color="#00000000" Offset="0.55"/><GradientStop Color="#70000000" Offset="0.82"/><GradientStop Color="#00000000" Offset="1"/>
      </RadialGradientBrush></Ellipse.Fill>
    </Ellipse>
    <Ellipse Canvas.Left="52" Canvas.Top="52" Width="256" Height="256" Stroke="#66FF9A2E" StrokeThickness="1"/>
    <Canvas Name="Rose">$($rose.ToString())</Canvas>
    <Path Name="Arc" StrokeThickness="4" Stroke="#CCFF9A2E" StrokeStartLineCap="Round" StrokeEndLineCap="Round"/>
    <Ellipse Name="Pulse" Canvas.Left="62" Canvas.Top="62" Width="236" Height="236" Stroke="#FF5FD38D" StrokeThickness="3" Visibility="Collapsed"/>
    <Polygon Points="180,50 173,36 187,36" Fill="#FFFFFFFF"/>
    <Path Name="Back" Visibility="Collapsed" Data="M162 250 V232 A18 18 0 0 1 198 232 V246 M188 238 L198 250 L208 238" StrokeThickness="5" StrokeStartLineCap="Round" StrokeEndLineCap="Round" StrokeLineJoin="Round"/>
<Canvas Name="Needle">
      <Path Name="Mark" Data="M180,24 L196,52 L180,44 L164,52 Z" Fill="#FFFF9A2E" Stroke="#FF1A1005" StrokeThickness="1.5"/>
      
    </Canvas>
    <TextBlock Name="Title" Canvas.Left="0" Canvas.Top="0" Width="360" TextAlignment="Center" Foreground="#FFDBE6F0" FontFamily="Segoe UI" FontSize="13" TextTrimming="CharacterEllipsis"/>
    <Border Canvas.Left="40" Canvas.Top="340" Width="280" Background="#A6070B10" CornerRadius="10" Padding="8,4,8,8">
      <StackPanel>
        <TextBlock Name="Dist" TextAlignment="Center" Foreground="#FFFFFFFF" FontFamily="Bahnschrift, Segoe UI" FontSize="32"/>
        <TextBlock Name="Hint" TextAlignment="Center" TextWrapping="Wrap" Foreground="#FFFF9A2E" FontFamily="Segoe UI" FontWeight="SemiBold" FontSize="15"/>
        <TextBlock Name="More" TextAlignment="Center" TextWrapping="Wrap" Foreground="#FFB9C8D6" FontFamily="Segoe UI" FontSize="13"/>
      </StackPanel>
    </Border>
  </Canvas>
</Window>
"@
$compass = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $compassXaml))
$cp = @{}
foreach ($name in 'Root', 'Zoom', 'Rose', 'Arc', 'Pulse', 'Needle', 'Mark', 'Back', 'Title', 'Dist', 'Hint', 'More') { $cp[$name] = $compass.FindName($name) }
$roseTurn = New-Object Windows.Media.RotateTransform 0, 180, 180
$needleTurn = New-Object Windows.Media.RotateTransform 0, 180, 180
$cp.Rose.RenderTransform = $roseTurn
$cp.Needle.RenderTransform = $needleTurn
$script:roseAngle = 0.0
$script:needleAngle = 0.0
$script:backSide = 0
# цель за спиной: значок разворота мигает; около 180° сторона не скачет
function Set-Back($turn, $brush) {
  if ($turn -eq $null -or [Math]::Abs($turn) -lt 135) {
    if ($script:backSide -ne 0) { $script:backSide = 0; $cp.Back.BeginAnimation([Windows.UIElement]::OpacityProperty, $null); $cp.Back.Visibility = 'Collapsed' }
    return 0
  }
  if ($script:backSide -eq 0) {
    $blink = New-Object Windows.Media.Animation.DoubleAnimation 1.0, 0.3, (New-Object Windows.Duration ([TimeSpan]::FromMilliseconds(600)))
    $blink.AutoReverse = $true; $blink.RepeatBehavior = [Windows.Media.Animation.RepeatBehavior]::Forever
    $cp.Back.BeginAnimation([Windows.UIElement]::OpacityProperty, $blink)
  }
  if ($script:backSide -eq 0 -or [Math]::Abs($turn) -lt 170) { $script:backSide = if ($turn -gt 0) { 1 } else { -1 } }
  $cp.Back.RenderTransform = New-Object Windows.Media.ScaleTransform $script:backSide, 1, 180, 232
  $cp.Back.Stroke = $brush; $cp.Back.Visibility = 'Visible'
  return $script:backSide
}
$script:pulsing = $false
$script:compassScale = 1.0
$paint = New-Object Windows.Media.BrushConverter
$orange = $paint.ConvertFromString('#FFFF9A2E'); $green = $paint.ConvertFromString('#FF5FD38D'); $red = $paint.ConvertFromString('#FFFF6B5E')

function Set-CompassClickThrough([bool]$on) {
  $h = (New-Object Windows.Interop.WindowInteropHelper $compass).Handle
  $style = [Explorer.Win]::GetWindowLong($h, -20) -bor 0x80000 -bor 0x08000000 -bor 0x80
  if ($on) { $style = $style -bor 0x20 } else { $style = $style -band (-bnot 0x20) }
  [void][Explorer.Win]::SetWindowLong($h, -20, $style)
}
# по умолчанию центр кольца совпадает с центром экрана
function Set-CompassPlace {
  if ($cfg.compassX -ne $null) { $x = [double]$cfg.compassX; $y = [double]$cfg.compassY }
  else { $x = [Windows.SystemParameters]::PrimaryScreenWidth / 2; $y = [Windows.SystemParameters]::PrimaryScreenHeight / 2 }
  $compass.Left = $x - 180 * $script:compassScale
  $compass.Top = $y - 180 * $script:compassScale
}
$compass.Add_SourceInitialized({ Set-CompassClickThrough (-not $script:moving) })
$compass.Add_MouseLeftButtonDown({
  if ($script:moving) {
    $compass.DragMove()
    $cfg.compassX = $compass.Left + 180 * $script:compassScale; $cfg.compassY = $compass.Top + 180 * $script:compassScale
    Save-Config
  }
})
$move.Add_Click({ Set-CompassClickThrough (-not $script:moving) })

function Send-Compass($data) {
  $w = New-Object Net.WebClient
  $w.Headers.Add('Content-Type', 'application/json')
  $w.Headers.Add('Origin', "http://127.0.0.1:$Port")
  try { [void]$w.UploadString("http://127.0.0.1:$Port/compass", ($data | ConvertTo-Json -Compress)) } catch {}
  $w.Dispose()
}
$stopItem = $menu.Items.Add('Остановить компас')
$stopItem.Add_Click({ Send-Compass @{ action = 'stop' } })

# плавный поворот кратчайшим путём; анимацию выполняет сама WPF
function Move-Angle($transform, [double]$from, [double]$to) {
  $next = $from + ((($to - $from) % 360 + 540) % 360) - 180
  $anim = New-Object Windows.Media.Animation.DoubleAnimation $next, ([Windows.Duration][TimeSpan]::FromMilliseconds(300))
  $anim.EasingFunction = New-Object Windows.Media.Animation.CubicEase
  $transform.BeginAnimation([Windows.Media.RotateTransform]::AngleProperty, $anim)
  $next
}
function Format-Distance([double]$m) {
  $ru = [Globalization.CultureInfo]::GetCultureInfo('ru-RU')
  if ($m -lt 1000) { "$([int]$m) м" } elseif ($m -lt 100000) { ($m / 1000).ToString('0.0', $ru) + ' км' } else { ($m / 1000).ToString('N0', $ru) + ' км' }
}
function Format-Time([int]$s) {
  if ($s -lt 60) { "$s с" } elseif ($s -lt 3600) { "$([Math]::Floor($s / 60)) мин $($s % 60) с" } else { "$([Math]::Floor($s / 3600)) ч $([Math]::Floor($s % 3600 / 60)) мин" }
}
function Set-Arc($turn, $brush) {
  if ($turn -eq $null -or [Math]::Abs($turn) -le 3) { $cp.Arc.Data = $null; return }
  $a = [double]$turn * [Math]::PI / 180
  $end = New-Object Windows.Point (180 + 120 * [Math]::Sin($a)), (180 - 120 * [Math]::Cos($a))
  $side = if ($turn -gt 0) { 'Clockwise' } else { 'Counterclockwise' }
  $segment = New-Object Windows.Media.ArcSegment $end, (New-Object Windows.Size 120, 120), 0, $false, $side, $true
  $figure = New-Object Windows.Media.PathFigure
  $figure.StartPoint = New-Object Windows.Point 180, 60
  $figure.Segments.Add($segment)
  $geometry = New-Object Windows.Media.PathGeometry
  $geometry.Figures.Add($figure)
  $cp.Arc.Data = $geometry
  $cp.Arc.Stroke = $brush
}
function Set-Pulse([bool]$on) {
  if ($on -eq $script:pulsing) { return }
  $script:pulsing = $on
  if ($on) {
    $cp.Pulse.Visibility = 'Visible'
    $anim = New-Object Windows.Media.Animation.DoubleAnimation 1.0, 0.2, ([Windows.Duration][TimeSpan]::FromMilliseconds(900))
    $anim.AutoReverse = $true; $anim.RepeatBehavior = [Windows.Media.Animation.RepeatBehavior]::Forever
    $cp.Pulse.BeginAnimation([Windows.UIElement]::OpacityProperty, $anim)
  } else { $cp.Pulse.BeginAnimation([Windows.UIElement]::OpacityProperty, $null); $cp.Pulse.Visibility = 'Collapsed' }
}

function Show-Compass($c) {
  $script:compassScale = $c.scale / 100
  if ($cp.Zoom.ScaleX -ne $script:compassScale) { $cp.Zoom.ScaleX = $script:compassScale; $cp.Zoom.ScaleY = $script:compassScale; Set-CompassPlace }
  $compass.Opacity = $c.opacity / 100
  $guide = $c.active -and $c.has -and -not $c.otherBody
  if ($c.active) {
    $cp.Title.Text = (@($c.target.name, ([string]::Format([Globalization.CultureInfo]::InvariantCulture, '{0:0.0000}, {1:0.0000}', [double]$c.target.lat, [double]$c.target.lon))) | Where-Object { $_ }) -join '  ·  '
  } else { $cp.Title.Text = 'Компас: перетащите меня' }
  if ($guide -and $c.heading -ne $null) { $script:roseAngle = Move-Angle $roseTurn $script:roseAngle (-[double]$c.heading) }
  $aligned = $guide -and $c.turn -ne $null -and [Math]::Abs($c.turn) -le 3
  $color = if ($c.arrived -or $aligned) { $green } else { $orange }
  if ($guide -and $c.turn -ne $null -and -not $c.arrived) {
    $cp.Needle.Visibility = 'Visible'
    $script:needleAngle = Move-Angle $needleTurn $script:needleAngle ([double]$c.turn)
  } else { $cp.Needle.Visibility = 'Collapsed' }
  $cp.Mark.Fill = $color; $cp.Hint.Foreground = $color
  Set-Pulse ([bool]($guide -and $c.arrived))
  if (-not $guide) {
    Set-Arc $null $orange
    $null = Set-Back $null $orange
    $cp.Dist.Text = '—'
    if ($c.otherBody) { $cp.Hint.Text = 'Цель на другом небесном теле'; $cp.Hint.Foreground = $red; $cp.More.Text = $c.target.body }
    else { $cp.Hint.Text = 'Жду координаты от игры'; $cp.More.Text = 'Они появляются у поверхности планеты' }
    return
  }
  $cp.Dist.Text = Format-Distance $c.distance
  Set-Arc $(if ($c.arrived) { $null } else { $c.turn }) $color
  $back = Set-Back $(if ($c.arrived) { $null } else { $c.turn }) $color
  $cp.Hint.Text = if ($c.arrived) { 'Вы у цели' }
    elseif ($c.turn -eq $null) { "Курс на цель $($c.bearing)°" }
    elseif ($aligned) { 'Курс верный' }
    elseif ($back -ne 0) { "Цель за спиной`nразворот $(if ($back -gt 0) { 'вправо' } else { 'влево' })" }
    elseif ($c.turn -gt 0) { "Вправо $($c.turn)°" }
    else { "Влево $([Math]::Abs($c.turn))°" }
  $more = @()
  if (-not $c.arrived) { $more += "курс $($c.bearing)°" }
  if ($c.eta -ne $null) { $more += "≈ $(Format-Time $c.eta)" }
  if ($c.descent -ne $null) { $more += "угол вниз $($c.descent)°" }
  if ($c.arrived) { $more += "точность около $(Format-Distance $c.arrive)" }
  $cp.More.Text = $more -join '  ·  '
}

$compassWeb = New-Object Net.WebClient
$compassWeb.Encoding = [Text.Encoding]::UTF8
$compassTimer = New-Object Windows.Threading.DispatcherTimer
$compassTimer.Interval = [TimeSpan]::FromMilliseconds(1000)
$compassTimer.Add_Tick({
  try {
    $c = $compassWeb.DownloadString("http://127.0.0.1:$Port/compass") | ConvertFrom-Json
    $stopItem.Enabled = [bool]$c.active
    # в картах и меню игры компас не мешает
    if (($c.active -and -not $c.hidden) -or $script:moving) {
      Show-Compass $c
      if (-not $compass.IsVisible) {
        $compass.Show(); Set-CompassPlace
        $h = (New-Object Windows.Interop.WindowInteropHelper $compass).Handle
        [void][Explorer.Win]::SetWindowPos($h, [IntPtr](-1), 0, 0, 0, 0, 0x13)
      }
    } elseif ($compass.IsVisible) { Set-Pulse $false; $compass.Hide() }
    $wait = if ($c.active -or $script:moving) { 250 } else { 1000 }
    if ($compassTimer.Interval.TotalMilliseconds -ne $wait) { $compassTimer.Interval = [TimeSpan]::FromMilliseconds($wait) }
  } catch { if ($compass.IsVisible) { $compass.Hide() } }
})
$compassTimer.Start()
