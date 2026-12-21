// Gerado por ./migra.py anos (wilbor-migracao). Não editar à mão:
// rode de novo e substitua o arquivo.
//
// Ano de cada trabalho migrado do Cargo, para os posts publicados antes
// de o ano ir no json_metadata (campo "year"). Comentários dizem quando o
// ano não veio do Cargo: do Vimeo, do título ou estimado (confirmar).

/** Pelo permlink do post. */
export const PROJECT_YEARS: Record<string, number> = {
  'sensei-20260111t142956992z': 2020,  // vimeo
  'jmxdlftq': 2022,
  'tkznbcmi': 2022,
  'song-story-onerpm': 2021,
  'kushaze-20261127': 2019,
  'marcelinho-da-lua-otto-20261125': 2019,
  'digitaldubs-gilberto-gil-20261124': 2019,
  'baco-exu-mv-bill-sant-adl-20261127': 2018,
  'rael-20261127': 2017,
  'rincon-sapiencia-20261125': 2017,
  'rita-lee-20261128': 2012,
  'mahmundi-20261129': 2016,  // vimeo
  'alabama-shakes-20261129': 2013,  // vimeo
  'bnegao-20261124': 2011,  // vimeo
  'tony-allen-20261129': 2012,
  'nacao-zumbi-20261124': 2009,  // vimeo
  'racionais-mcs-20260114t010646270z': 2013,
  'braza-obra-utopia-20261129': 2017,
  'manifesto-coletivo-xv-20261129': 2019,
  'carve-ny-20261130': 2015,
  'mocambo-berlin-20261130': 2013,
  'curumin-20261130': 2015,  // vimeo
  'republica-do-skate-20261130': 2011,
  'o-processo-2-20261201': 2011,  // vimeo
  'studio-rj-20261125': 2011,
  'leo-lopes-ama-a-xv-20261201': 2012,
  'street-line-20250923t221443132z': 2016,
  'rap-do-surfista-1741242563593': 2016,
  'viva-o-ludico-20261125': 2016,  // estimado
  'xsimmbzk': 2006,
  'sensei-20260111t143520752z': 2009,
  'abre-caminhos-20261125': 2009,
  'o-processo-1-20261207': 2009,
  'converse-2010-20261125': 2010,
  'curumin-guizado-20261204': 2009,  // vimeo
  'nike-20261126': 2012,  // estimado
  'necessidade-basica-20261126': 2011,
  'converse-2011-20261202': 2011,
  'ska-sax-galerio-2014-20261126': 2014,
  'color-bar-20261126': 2011,
  'methafoto-20261127': 2011,  // estimado
  'munny-20251009t013310972z': 2010,  // vimeo
  'crail-trucks-enxaqueca': 2009,
  'golearte-copa-africa-2010-circo-voador': 2010,  // título
  'street-line': 2007,
  'festival-de-cultura-digital': 2011,
  'drinks': 2011,
  'copa-africa-2010-circo-voador': 2010,
  'cha-da-alice': 2010,
  'mola-2010': 2010,
  'eleicoes-circo-voador-2010': 2010,
  'sempre-de-ouvidos-a-sua-mae': 2010,
  'verao-no-circo-2010': 2010,
};

/** Pelo título normalizado (minúsculas, sem acento, só letras e números). */
export const PROJECT_YEARS_BY_TITLE: Record<string, number> = {
  'sensei marcelinho da lua helio bentes': 2020,  // vimeo
  'rap do surfista': 2022,
  'jahzz take five': 2022,
  'song story onerpm': 2021,
  'kushaze': 2019,
  'marcelinho da lua otto': 2019,
  'digitaldubs gilberto gil': 2019,
  'baco exu mv bill sant adl': 2018,
  'rael': 2017,
  'rincon sapiencia': 2017,
  'rita lee': 2012,
  'mahmundi': 2016,  // vimeo
  'alabama shakes': 2013,  // vimeo
  'bnegao': 2011,  // vimeo
  'tony allen': 2012,
  'nacao zumbi': 2009,  // vimeo
  'racionais mcs': 2013,
  'braza obra utopia': 2017,
  'manifesto coletivo xv': 2019,
  'carve ny': 2015,
  'mocambo berlin': 2013,
  'curumin': 2015,  // vimeo
  'republica do skate': 2011,
  'o processo 2': 2011,  // vimeo
  'studio rj': 2011,
  'leo lopes ama a xv': 2012,
  'frete gratis': 2016,
  'grace jones t': 2016,
  'viva o ludico': 2016,  // estimado
  'drop dead': 2006,
  'pitty': 2009,
  'snstsia': 2015,  // vimeo
  'miles': 2016,
  'i love xv mmxvi': 2016,
  'abre caminhos': 2009,
  'ceu': 2012,
  'total slaker': 2016,  // vimeo
  'warpaint': 2011,
  'sublime with home': 2011,
  'metronomy': 2011,
  'medulla': 2015,  // vimeo
  'rashid': 2013,
  'misfits': 2011,
  'otto': 2012,
  'jake klar': 2015,  // vimeo
  'letuce': 2010,
  'jorge ben jor': 2009,  // vimeo
  'paisagem sonora atrito visual': 2017,  // vimeo
  'opanije': 2014,
  'o processo 1': 2009,
  'fishbone': 2010,  // vimeo
  'social distortion': 2010,
  'i o d': 2016,  // vimeo
  'marcelo d2': 2011,
  'skatalites': 2011,
  'curumin guizado': 2009,  // vimeo
  'sangue e suor': 2012,  // vimeo
  '021 rsrj': 2002,
  'orquestra voadora': 2009,
  'marilyn carino': 2016,  // vimeo
  'ny dancers': 2015,  // vimeo
  'aguas passadas': 2012,
  'nike': 2012,  // estimado
  'o rei da xv': 2013,
  'familia xv': 2011,
  'i love xv': 2010,
  'i love xv 2013': 2013,
  'necessidade basica': 2011,
  'skate e verdade': 2012,
  'moog': 2009,
  'built to spill live in berlin the plan rjinberlin': 2013,  // vimeo
  'ska sax galerio 2014': 2014,
  'color bar': 2011,
  'methafoto': 2011,  // estimado
  'praia a vista': 2011,  // vimeo
  'grito rock': 2010,
  'mr cat': 2013,
  'munny': 2010,  // vimeo
  'crail trucks enxaqueca': 2009,
  'golearte copa africa 2010 circo voador': 2010,  // título
  'street line': 2007,
  'festival de cultura digital': 2011,
  'drinks': 2011,
  'copa africa 2010 circo voador': 2010,
  'cha da alice': 2010,
  'mola 2010': 2010,
  'eleicoes circo voador 2010': 2010,
  'sempre de ouvidos a sua mae': 2010,
  'verao no circo 2010': 2010,
};
