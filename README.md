# Pega Varetas

Um jeito divertido de contar seus pontos no pega varetas

https://dotenorio.github.io/pega-varetas/

## Como funciona

Escreva o nome de 2 a 6 jogadores e toque em **Jogar**. Cada jogador marca, com os botões **+** e **−**, as varetas de cada cor que pegou, e o placar sai na hora. O ponto dourado mostra quem está ganhando. O app sabe quantas varetas de cada cor tem o jogo, então ninguém marca mais do que existe na mesa. Quando todas as varetas são pegas, ele mostra o vencedor e a classificação.

A pontuação e a quantidade de varetas de cada cor mudam conforme o fabricante e a combinação da família: ajuste em **Pontos e varetas**. O padrão é:

| Cor | Pontos | Varetas |
| --- | --- | --- |
| Amarelo | 5 | 14 |
| Verde | 10 | 6 |
| Azul | 35 | 6 |
| Vermelho | 50 | 14 |
| Preto | 100 | 1 |

A partida fica salva no aparelho: dá para fechar e abrir de novo sem perder os pontos. Funciona offline e pode ser instalado como app (PWA) no Android, no iPhone e no computador, com tema claro e escuro.

## Capturas de tela

| Jogadores | Partida | Tema escuro | Fim de jogo |
| --- | --- | --- | --- |
| ![Cadastro dos jogadores](./screenshots/setup.png) | ![Partida em andamento](./screenshots/jogo.png) | ![Partida no tema escuro](./screenshots/jogo-escuro.png) | ![Vencedor e classificação](./screenshots/fim.png) |

## Motivação

Dia desses jogando Pega Varetas com meu filho de 5 anos, ele resolveu considerar os pontos de cada cor de vareta, e me fez buscar na internet os valores e fazer as contas para descobrir quem realmente tinha ganho.. Eu perdi é claro! Mas vi ali a oportunidade de fazer um app realmente útil e aqui estamos..

## Co-autores

- [Fábio Rogério SJ](https://github.com/fabiorogeriosj) - Criador do [MobileUI](https://mobileui.github.io/) e responsável pelo belíssimo design e logo do aplicativo. Sem dúvida o maior incentivador dessa brincadeira.
- [Vinícius Rufine](https://github.com/vrufine) - Grande entusiasta do projeto, ajudou demais com seus feedbacks pontuais, testes e conhecimentos. Ver sua cara de satisfação a cada versão do aplicativo foi uma grande motivação.

## Histórico

A primeira versão, de 2018, era um app Android feito com Cordova e [MobileUI](https://mobileui.github.io/) e publicado na Google Play. A versão 2 é um site instalável (PWA), sem dependências, que roda em qualquer aparelho. O código da versão Android (1.4.7) continua no histórico, no commit [8c7c34b](https://github.com/dotenorio/pega-varetas/tree/8c7c34b3c7efb60e4697aaf835d11b88fbabc1cf).

## Desenvolvimento

Requer Node.js 22 ou mais novo.

```bash
npm install
npm run dev    # abre em http://localhost:8000
npm run lint
npm test
```

O site é estático: tudo fica em `src/` e não há etapa de build. A regra do jogo (pontos, varetas na mesa, vencedor) fica em `src/game.js`, com testes em `test/`. A cada push na `master`, o GitHub Actions publica `src/` no GitHub Pages.
