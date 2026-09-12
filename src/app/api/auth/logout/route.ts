import { COOKIE_NAME } from "@/lib/auth";
import { jsonOk } from "@/lib/api-utils";

export async function POST() {
  const response = jsonOk({ success: true });
  response.cookies.set(COOKIE_NAME, "", { maxAge: 0, path: "/" });
  return response;
}
