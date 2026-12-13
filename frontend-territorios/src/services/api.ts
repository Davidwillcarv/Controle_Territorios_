import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  headers: {
    "X-Requested-With": "XMLHttpRequest",
  },
});

let credenciais: {
  username: string;
  password: string;
} | null = null;

let tokenCsrf: string | null = null;
let headerCsrf = "X-CSRF-TOKEN";

export async function autenticar(
  username: string,
  password: string
): Promise<void> {

  limparAutenticacao();

  credenciais = { username, password };

  try {
    await api.get("/auth/me");

    const resposta = await api.get("/auth/csrf");

    tokenCsrf = resposta.data.token;
    headerCsrf = resposta.data.headerName;

  } catch (erro) {
    limparAutenticacao();
    throw erro;
  }
}

export function limparAutenticacao(): void {
  credenciais = null;
  tokenCsrf = null;
  headerCsrf = "X-CSRF-TOKEN";
}

api.interceptors.request.use((config) => {

  if (credenciais) {
    config.auth = credenciais;
  }

  const metodo = config.method?.toUpperCase();

  if (
    tokenCsrf &&
    metodo &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(metodo)
  ) {
    config.headers.set(headerCsrf, tokenCsrf);
  }

  return config;
});

export interface Usuario {
  id?: number;
  nome: string;
  email: string;
}

export interface Territorio {
  id?: number;
  nomeOuNumero: string;
  ocupado?: boolean;
}

export interface RegistroRetirada {
  id: number;
  usuario: Usuario;
  territorio: Territorio;
  dataRetirada: string;
  previsaoRenovacao: string;
  dataRenovacao?: string | null;
  entregaObrigatoria: string;
  dataDevolucao?: string;
  alertaStatus?: string;
}