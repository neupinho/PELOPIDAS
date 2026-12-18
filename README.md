# Pelópidas · Mapa das linhas

Se o Terminal Integrado Pelópidas Silveira, em Paulista (PE), fechasse para obras, quais linhas poderiam mudar de terminal? Quem depende de uma ligação direta precisaria fazer outra integração?

Este mapa interativo nasceu para ajudar passageiros da Região Metropolitana do Recife a discutir essas perguntas. Ele reúne **23 linhas de ônibus** e permite comparar o percurso de referência de cada uma com uma proposta de desvio.

> **Simulação independente.** Janeiro de 2027 é a data escolhida para o cenário do estudo. O fechamento, os desvios e os locais de embarque não estão confirmados. Antes de viajar, consulte o [RUMO do Grande Recife](https://virtual.granderecife.pe.gov.br/rumo/).

## Experimente com a linha 1906

1. Acesse o [mapa do Pelópidas](https://neupinho.github.io/PELOPIDAS/) ou baixe o projeto, extraia a pasta e abra [index.html](index.html) no navegador.
2. Busque **1906** e selecione **Comparar**. Em azul, veja o percurso entre o TI Pelópidas e o TI Macaxeira. Em verde tracejado, veja a hipótese de a linha partir do TI Rio Doce.
3. Selecione **Ampliar mudança** para examinar o trecho alterado. Alterne entre **Principal** e **Via Mirueira** para explorar as duas variantes.

Para consultar o mapa sem internet, escolha **Rede GTFS**. A base local mostra corredores de ônibus, terminais e pontos de referência. Os marcadores servem para orientação geográfica e não indicam locais de embarque.

## De onde vêm os trajetos

O estudo parte de hipóteses sobre as linhas 1931, 1906 e 1909 e propõe alternativas para as demais. Os percursos simulados combinam trechos da rede existente com ligações estimadas. Cada traçado representa um sentido de viagem. A volta pode passar por outras ruas.

- **Traçados de referência** — Dados de transporte público em formato GTFS do Grande Recife, versão de 14/12/2026. É possível importar outro arquivo GTFS em ZIP diretamente no navegador.
- **Frota e viagens em dias úteis** — Dados consultados no [RUMO](https://virtual.granderecife.pe.gov.br/rumo/itinerarios/) em 17/12/2026. O mapa não acompanha os ônibus em tempo real.
- **Mapa de ruas** — CARTO e OpenStreetMap. A opção **Comparar com OSRM** envia pontos de referência da linha ao serviço de roteamento, que estima o caminho usando um perfil de carro. O arquivo GTFS importado permanece no dispositivo.

## Desenvolvimento

O site usa HTML, CSS e JavaScript. Abra `index.html` no navegador, mantendo os arquivos da pasta juntos. Ao abrir o arquivo localmente, o botão **Compartilhar** gera um link para a linha selecionada no GitHub Pages.

As hipóteses de cada linha estão em [lines.js](lines.js). O arquivo [alignment.js](alignment.js) monta os trajetos simulados, e [map.js](map.js) desenha as linhas e controla a navegação.

## Publicação

Em [Settings → Pages](https://github.com/neupinho/PELOPIDAS/settings/pages), selecione **Deploy from a branch**, escolha **main** e **/ (root)** e clique em **Save**. O GitHub Pages publica os arquivos da raiz a cada envio para a branch `main`.

O arquivo vazio `.nojekyll` indica ao GitHub Pages que os arquivos já estão prontos para publicação e dispensa o processamento pelo Jekyll.

O site publicado usa OpenStreetMap e a rede GTFS. Mantenha a configuração opcional do CARTO em `config.local.js`, ignorado pelo Git. Evite enviar essa pasta manualmente com arquivos locais.

## Créditos

Projeto desenvolvido com a ajuda do **Astra 6.3** e **@jvneup**.
