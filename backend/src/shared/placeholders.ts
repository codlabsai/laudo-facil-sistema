export function mergePlaceholders(
  text: string,
  params: Record<string, string | number | boolean | null | undefined>
): string {
  return text.replace(/\$(\w+)\$/g, (_, key: string) => {
    const val = params[key];
    return (val ?? "").toString();
  });
}
