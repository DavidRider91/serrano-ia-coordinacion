param([Parameter(Mandatory=$true)][string]$Store)
$ErrorActionPreference = 'Stop'
if ($Store -notmatch '^[A-Za-z]:\\' -or $Store.Substring(2).Contains(':')) { throw 'Use an absolute local path' }
$dir = [IO.Path]::GetFullPath($Store)
$profile = [IO.Path]::GetFullPath([Environment]::GetFolderPath('LocalApplicationData'))
if (-not [string]::Equals([IO.Path]::GetDirectoryName($dir), $profile, 'OrdinalIgnoreCase')) { throw 'Reservation directory must be directly under the service profile LocalAppData' }
$drive = [IO.DriveInfo]::new([IO.Path]::GetPathRoot($dir))
if ($drive.DriveType -ne 'Fixed' -or $drive.DriveFormat -ne 'NTFS') { throw 'Local fixed NTFS volume required' }
for ($part = [IO.DirectoryInfo]::new($dir); $null -ne $part; $part = $part.Parent) {
  $entry = Get-Item -LiteralPath $part.FullName -Force
  if (-not $entry.PSIsContainer -or ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Reparse points and non-directories are not accepted' }
}
$sidType = [Security.Principal.SecurityIdentifier]
$service = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$acl = Get-Acl -LiteralPath $dir
if ($acl.GetOwner($sidType).Value -ne $service -or -not $acl.AreAccessRulesProtected) { throw 'The service must own the directory and its DACL must not inherit' }
$rules = @($acl.GetAccessRules($true, $true, $sidType))
if ($rules.Count -ne 1) { throw 'An exclusive inheritable service ACE is required' }
$r = $rules[0]
$inherit = [Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit'
if ($r.IdentityReference.Value -ne $service -or $r.AccessControlType -ne 'Allow' -or
    $r.FileSystemRights -ne 'FullControl' -or $r.InheritanceFlags -ne $inherit -or
    $r.PropagationFlags -ne 'None' -or $r.IsInherited) { throw 'Unexpected reservation DACL' }
