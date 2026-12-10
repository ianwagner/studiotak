type ResponseAdapter = {
  setHeader(name: string, value: string): void;
  status(value: number): ResponseAdapter;
  json(value: unknown): Response;
};
declare function handleCareers(request: { method: string; body: unknown }, response: ResponseAdapter): Promise<Response>;
export = handleCareers;
