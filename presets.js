// Atalhos de filtro. Para criar um novo, copie um bloco e ajuste.
// Cada atalho tem "regras"; uma linha aparece se bater com QUALQUER regra (união).
// Dentro da regra: processo (igual) E, se informado, subprocesso (igual a qualquer item da lista).
// Comparação ignora acentos, maiúsculas e espaços extras.
// "icone": inbox, user, swap, eye, star, phoneoff, download, activity ou filter (padrão).
window.MK_PRESETS = [
  {
    nome: "Caixa",
    icone: "inbox",
    regras: [
      { processo: "Suporte", subprocessos: ["Em tratativa", "Contato Agendado"] },
      { processo: "Suporte/App Sac" }
    ]
  },
  {
    nome: "Sem contato",
    icone: "phoneoff",
    regras: [
      { processo: "Suporte", subprocessos: ["Sem contato"] }
    ]
  },
  {
    nome: "Troca de titularidade",
    icone: "swap",
    chave: "troca", // ligado a "ocultarTroca" nas configurações
    regras: [
      { processo: "Suporte", subprocessos: ["Troca de titularidade"] }
    ]
  },
  {
    nome: "Supervisão",
    icone: "eye",
    chave: "supervisao", // ligado a "ocultarSupervisao" nas configurações
    regras: [
      // a comparação ignora acentos e maiúsculas: cobre "Supervisão" e "supervisao"
      { processo: "Suporte", subprocessos: ["Supervisão", "Suporte Premium"] }
    ]
  }
];
