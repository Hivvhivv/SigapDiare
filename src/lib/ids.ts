/** Id MongoDB yang valid. Id lain membuat Prisma melempar error, jadi cek dulu id dari request. */
export function isObjectId(value: string) {
  return /^[a-f0-9]{24}$/i.test(value);
}
