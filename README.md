# MK Atalhos de Atendimento

Extensão Chrome (Manifest V3) que adiciona, na tela de atendimentos do MK (`sac.eteccnet.com.br/mk/`), uma barra de atalhos de filtro.

## Atalhos

- **Caixa**: Processo Suporte com subprocesso "Em tratativa" ou "Contato Agendado", mais o processo "Suporte/App Sac"
- **Sem contato**: Processo Suporte, subprocesso "Sem contato"
- **Troca de titularidade**: Processo Suporte, subprocesso "Troca de titularidade" (oculto por padrão)
- **Supervisão**: Processo Suporte, subprocessos "Supervisão" ou "Suporte Premium" (oculto por padrão)
- **Meus atendimentos**: filtra a coluna Resgate pelo usuário do operador
- **Submarcadores** (segunda linha da barra, somam-se ao atalho ativo): Resgate "Sem resgate" e O.S "Inexistente", "Concluído", "Agendada" ou "Sem agendamento" (mais de uma opção de O.S vale como "ou")
- **Minimizar**: o botão “–” da barra a transforma em bolha ou quadrado (forma escolhida no menu); clique nela para reabrir, arraste para mover. Um ponto vermelho avisa que há filtro ligado
- **Atualizar**: recarrega só a grade (sem recarregar a página) e reaplica os filtros; roda sozinho a cada 3 minutos depois do primeiro Carregar tudo (dá para desligar no menu)
- **Carregar tudo**: aciona "Todos os dados / Filtrar no servidor"; os filtros ficam travados até o primeiro clique
- **Diagnóstico**: copia colunas e combinações Processo/Subprocesso (oculto por padrão)

## Instalação (modo desenvolvedor)

1. Abra `chrome://extensions` e ative o **Modo do desenvolvedor**.
2. Clique em **Carregar sem compactação** e escolha esta pasta.
3. Abra o MK e a tela de atendimentos.

## Configurações

O ícone da extensão abre o menu: usuário do operador, cor da barra e dos ícones (cores prontas ou Hex), barra reduzida (só ícones), botões e subfiltros ocultos, atualização automática e posição da barra (que pode ser arrastada pela alça ⠿).

## Como funciona

A grade de atendimentos do MK é uma tabela Webix. O filtro usa a API da própria grade, por isso o script de conteúdo roda no mundo da página (`world: MAIN`) e `bridge.js` leva as configurações do `chrome.storage` até ele.

Para criar ou editar atalhos, veja `presets.js`.
