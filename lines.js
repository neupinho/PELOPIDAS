const P = 'TI Pelópidas',
  A = 'TI Abreu e Lima',
  E = 'TI PE-15',
  R = 'TI Rio Doce',
  M = 'TI Macaxeira',
  J = 'TI Joana Bezerra',
  I = 'TI Igarassu',
  X = 'Entorno do Pelópidas',
  V = 'Viaduto da PE-22',
  C = 'Centro de Paulista',
  B = 'Praça de Jardim Paulista',
  F = 'Estrada do Frio',
  N = 'Paulista North Way',
  H = 'Hospital Miguel Arraes',
  D = 'Maranguape I',
  G = 'Av. Agamenon Magalhães',
  K = 'Centro do Recife',
  Z = 'Sítio Histórico de Igarassu';
const lines = {},
  rev = (x) => x.slice().reverse(),
  pe = T[1933].slice(0, 11),
  ab = T[1933].slice(10),
  rd = rev(T[1952].slice(1)),
  ext = [-7.94691, -34.87794];
function add(id, f, v, now, next, path, names, note, kind = 'Mudança de terminal') {
  lines[id] = { id, f, v, now, next, path, names, note, kind, old: T[id] };
}
function feed(id, f, v, name, via, note) {
  let coast = [1922, 1944, 1953, 1955, 1958].includes(id);
  add(
    id,
    f,
    v,
    [P, name],
    [E, name],
    coast
      ? [...pe.slice(0, 10), [-7.9498, -34.8774], ...T[id].slice(2)]
      : [...pe.slice(0, 10), ext, ...T[id].slice(1)],
    [E, ...via, name],
    note,
  );
}
const coastText =
  'A linha seguiria da PE-22 para o TI PE-15 em Olinda. Quem vai ao centro de Paulista precisaria conferir onde fazer a conexão.';
feed(
  1922,
  10,
  118,
  'Pau Amarelo',
  [V, 'PE-22', 'Mané Pá'],
  coastText +
    ' O desenho toma como referência o sentido de retorno invertido. A ida pode usar outras vias.',
);
feed(
  1931,
  4,
  76,
  'Jardim Paulista Baixo',
  [X, C, 'Avenida C', B, 'Av. Tancredo Neves'],
  'A linha atenderia o centro de Paulista e seguiria pela PE-15 até Olinda. A Rua 07 continuaria como referência em Jardim Baixo.',
);
feed(
  1932,
  3,
  54,
  'Jardim Paulista Alto',
  [X, C, 'Avenida C', B, 'Av. Vice-Prefeito José Rodrigues Costa Filho'],
  'Como divide boa parte do itinerário com a 1931, poderia seguir até Olinda pelo mesmo corredor, mantendo o acesso à Rua 160.',
);
feed(
  1943,
  4,
  64,
  'Mirueira',
  [X, C, B, 'Rua 125', 'Av. João Paulo II'],
  'A ligação entre a Praça D e o centro de Paulista continuaria, com extensão a Olinda. A variante da 1906 seguiria como opção para Macaxeira.',
);
feed(1944, 9, 104, 'Maria Farinha', [V, 'PE-22', 'PE-01', 'Loteamento Conceição'], coastText);
feed(
  1945,
  3,
  59,
  'Jaguarana (Alameda)',
  [X, 'Rua do Nobre', 'PE-22'],
  'O ônibus passaria pela região do Nobre e continuaria até Olinda sem entrar no Pelópidas.',
);
feed(1953, 7, 113, 'Maranguape II', [V, 'PE-22', 'Avenida B', 'Avenida A'], coastText);
feed(
  1955,
  3,
  30,
  'Cj. Praia do Janga',
  [V, 'PE-22', 'Igaratinga', 'Engenho Maranguape', 'PE-01'],
  coastText + ' O trecho interno do conjunto é aproximado.',
);
feed(
  1958,
  7,
  95,
  'Costa Azul',
  [V, 'PE-22', 'Mané Pá', 'Igaratinga'],
  coastText + ' O trecho até a Rua Manoel de Araújo é aproximado.',
);
for (const [id, f, v, name, via] of [
  [1934, 4, 68, 'Arthur Lundgren I', 'Av. Palmares'],
  [1935, 3, 59, 'Paratibe', 'Rua Henrique Dias'],
  [1941, 2, 47, 'Arthur Lundgren II', 'Rua Surubim'],
]) {
  let path =
    id === 1941
      ? [...rev(ab.slice(8)), ...T[id].slice(8)]
      : id === 1934
        ? [...rev(ab.slice(4)), [-7.93331, -34.88917], ...T[id].slice(19)]
        : [...rev(ab.slice(4)), [-7.93331, -34.88917], [-7.93271, -34.89305], ...T[id].slice(9)];
  add(
    id,
    f,
    v,
    [P, name],
    [A, name],
    path,
    [A, 'PE-15', via, name],
    'A integração passaria para Abreu e Lima. A ligação direta com o centro de Paulista poderia ser perdida. O acesso ao bairro é uma hipótese e depende da definição das vias locais.',
  );
}
for (let id of ['1906', '1906M']) {
  let mir = id === '1906M';
  add(
    id,
    15,
    180,
    [P, M],
    [R, M],
    [...rd, ...T[id].slice(2)],
    [
      R,
      'Av. Brasil',
      D,
      'Rua 26',
      V,
      F,
      ...(mir ? ['Estrada da Mirueira', 'Praça D', 'Rua 137', 'Rua 125'] : ['Avenida C']),
      B,
      'BR-101',
      M,
    ],
    (mir
      ? 'Esta variante manteria o desvio até a Praça D e voltaria por Jardim Paulista. '
      : 'A linha seguiria pela Avenida C e pela Praça de Jardim Paulista. ') +
      'O trecho de Rio Doce ao viaduto usaria parte da 1952. A ligação direta do Pelópidas à Macaxeira deixaria de existir. A frota indicada inclui as duas variantes.',
  );
}
add(
  1952,
  13,
  170,
  [P, R],
  [R, M],
  lines[1906].path,
  lines[1906].names,
  'Nesta hipótese, a 1906 absorveria o trecho de Rio Doce a Maranguape I e seguiria à Macaxeira. A ligação direta ao Pelópidas seria perdida. A incorporação da 1952 não foi anunciada.',
  'Possível fusão com a 1906',
);
for (let [id, f, v, name, via, note] of [
  [
    1909,
    28,
    215,
    J,
    [G],
    'A 1909 sairia de Abreu e Lima e manteria a ligação direta com Joana Bezerra. A 1913 continuaria como alternativa a partir do TI PE-15.',
  ],
  [
    1977,
    17,
    136,
    'Conde da Boa Vista',
    ['Olinda'],
    'O serviço para a Boa Vista poderia começar em Abreu e Lima. Outra possibilidade seria um retorno provisório em Paulista.',
  ],
  [
    1076,
    20,
    154,
    'PCR (Parador)',
    ['Olinda'],
    'Simulamos a transferência de viagens para a 1062, que já sai de Abreu e Lima. Também seria possível reforçar a 1100 a partir do TI PE-15. A manutenção do código 1076 é incerta.',
  ],
]) {
  add(
    id,
    f,
    v,
    [P, name],
    [A, name],
    [...rev(ab.slice(1)), ext, ...T[id].slice(1)],
    [A, H, N, X, E, ...via, K].map((x) => (x === K ? name : x)),
    note,
    id === 1076 ? 'Possível reforço da 1062' : 'Extensão até Abreu e Lima',
  );
}
add(
  1948,
  2,
  22,
  [A, P],
  [A, X],
  [...T[1948].slice(0, -1), ext],
  [A, 'Av. Palmares', 'Rua Henrique Dias', 'Arthur Lundgren I', C, X],
  'A circular manteria o percurso pelos bairros, com retorno em Paulista. O ponto de retorno e o atendimento específico a Arthur II dependeriam do plano oficial.',
  'Retorno externo',
);
for (let [id, f, v, start, end, via] of [
  [1062, 20, 142, A, 'PCR (Parador)', []],
  [1933, 4, 51, E, A, []],
  [1946, 14, 84, I, 'Recife (BR-101)', ['BR-101']],
  [1963, 18, 135, I, E, [Z]],
  [1967, 14, 83, I, 'Recife (Sítio Histórico)', [Z]],
]) {
  let path = T[id].map(([a, b]) =>
    Math.abs(a + 7.9469) < 0.0017 && Math.abs(b + 34.8777) < 0.002 ? ext : [a, b],
  );
  add(
    id,
    f,
    v,
    [start, end],
    [start, end],
    path,
    id === 1933 ? [E, X, N, H, A] : [start, ...via, N, X, E, ...(end === E ? [] : [end])],
    'Os terminais seriam mantidos. A linha passaria pela PE-15 sem entrar no Pelópidas. Uma parada externa ainda dependeria de autorização.' +
      (id === 1933
        ? ' A extensão da 1909 poderia mudar a frequência desta linha.'
        : id === 1062
          ? ' Poderia receber veículos da 1076.'
          : ''),
    'Passagem externa',
  );
}
