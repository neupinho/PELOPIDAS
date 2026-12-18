# Pelópidas · Mapa das linhas

Se o Terminal Integrado Pelópidas Silveira, em Paulista (PE), fechasse para obras, quais linhas poderiam mudar de terminal? Quem depende de uma ligação direta precisaria fazer outra integração?

Este mapa interativo nasceu para ajudar passageiros da Região Metropolitana do Recife a discutir essas perguntas. Ele reúne **23 linhas de ônibus** e permite comparar o percurso de referência de cada uma com uma proposta de desvio.

> **Simulação independente.** Janeiro de 2027 é a data escolhida para o cenário do estudo. O fechamento, os desvios e os locais de embarque não estão confirmados. Antes de viajar, consulte o [RUMO do Grande Recife](https://virtual.granderecife.pe.gov.br/rumo/).

## Experimente com a linha 1906

1. Baixe o projeto, extraia a pasta e abra [Pelopidas-site/index.html](Pelopidas-site/index.html) no navegador. Mantenha os arquivos JavaScript e CSS na mesma pasta do HTML.
2. Busque **1906** e selecione **Comparar**. Em azul, veja o percurso entre o TI Pelópidas e o TI Macaxeira. Em verde tracejado, veja a hipótese de a linha partir do TI Rio Doce.
3. Selecione **Ampliar mudança** para examinar o trecho alterado. Alterne entre **Principal** e **Via Mirueira** para explorar as duas variantes.

Para consultar o mapa sem internet, escolha **Rede GTFS**. A base local mostra corredores de ônibus, terminais e pontos de referência. Os marcadores servem para orientação geográfica e não indicam locais de embarque.

## De onde vêm os trajetos

O estudo parte de hipóteses sobre as linhas 1931, 1906 e 1909 e propõe alternativas para as demais. Os percursos simulados combinam trechos da rede existente com ligações estimadas. Cada traçado representa um sentido de viagem. A volta pode passar por outras ruas.

- **Traçados de referência** — Dados de transporte público em formato GTFS do Grande Recife, versão de 14/12/2026. É possível importar outro arquivo GTFS em ZIP diretamente no navegador.
- **Frota e viagens em dias úteis** — Dados consultados no [RUMO](https://virtual.granderecife.pe.gov.br/rumo/itinerarios/) em 17/12/2026. O mapa não acompanha os ônibus em tempo real.
- **Mapa de ruas** — CARTO e OpenStreetMap. A opção **Comparar com OSRM** envia pontos de referência da linha ao serviço de roteamento, que estima o caminho usando um perfil de carro. O arquivo GTFS importado permanece no dispositivo.

## Desenvolvimento

O site usa HTML, CSS e JavaScript e pode ser aberto sem instalar dependências. No VS Code, abra a raiz do repositório, selecione **Pelópidas - Edge** ou **Pelópidas - Chrome** em **Executar e Depurar** e pressione **F5**.

As hipóteses de cada linha estão em [lines.js](Pelopidas-site/lines.js). O arquivo [alignment.js](Pelopidas-site/alignment.js) monta os trajetos simulados, e [map.js](Pelopidas-site/map.js) desenha as linhas e controla a navegação.

## Créditos

Projeto desenvolvido com a ajuda do **Astra 6.3** e **@jvneup**.
