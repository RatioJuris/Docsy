export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}): string | null {
  if (path.startsWith('content://') || path.startsWith('file://')) {
    return initial ? '/' : null;
  }
  return path;
}
