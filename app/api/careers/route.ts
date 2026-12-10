import handleCareers from "@/lib/careers.cjs";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Please complete the form and try again." }, { status: 400 });
  }
  const headers = new Headers();
  let status = 200;
  return handleCareers({ method: "POST", body }, {
    setHeader(name: string, value: string) { headers.set(name, value); },
    status(value: number) { status = value; return this; },
    json(value: unknown) { return Response.json(value, { status, headers }); }
  });
}
