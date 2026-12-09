// Configuração do Alencar's Home.
// Para salvar no Supabase (versão do GitHub), preencha a URL e a chave "anon public"
// do projeto (Supabase → Project Settings → API) e o e-mail de login de cada pessoa.
// A chave anon pode ficar aqui: quem protege os dados são as regras (RLS) do banco.
// Nunca coloque aqui a chave "service_role".
window.HOME_CONFIG = {
  supabaseUrl: 'https://xhmiiwtgnjnjfsjygfmp.supabase.co',
  supabaseAnonKey: 'sb_publishable_xXtDDhF3--o-UZVGFBUhng_FeONp0Dp',
  pessoas: {
    a: { nome: 'Julia', email: 'julia.scavazza@gmail.com' },
    b: { nome: 'Paulinho', email: 'paulo.dias.alencar@gmail.com' }
  }
};
