export type Project = {
  slug: string;
  client: string;
  /** Imagem usada na página inicial. */
  cover: string;
  images: string[];
};

export const projects: Project[] = [
  {
    slug: 'conect-frota',
    client: 'Contratta Technology Ltda',
    cover: '/portfolio/conect-frota/01.png',
    images: [
      '/portfolio/conect-frota/01.png',
      '/portfolio/conect-frota/02.png',
      '/portfolio/conect-frota/03.png',
      '/portfolio/conect-frota/04.png',
      '/portfolio/conect-frota/05.png',
      '/portfolio/conect-frota/06.png',
      '/portfolio/conect-frota/07.png',
      '/portfolio/conect-frota/08.png',
    ],
  },
  {
    slug: 'monica-soltau',
    client: 'MS Jogos Educativos Ltda',
    cover: '/portfolio/monica-soltau/01.png',
    images: [
      '/portfolio/monica-soltau/01.png',
      '/portfolio/monica-soltau/02.png',
      '/portfolio/monica-soltau/03.png',
      '/portfolio/monica-soltau/04.png',
      '/portfolio/monica-soltau/05.png',
      '/portfolio/monica-soltau/06.png',
      '/portfolio/monica-soltau/07.png',
      '/portfolio/monica-soltau/08.png',
      '/portfolio/monica-soltau/09.png',
      '/portfolio/monica-soltau/10.png',
      '/portfolio/monica-soltau/11.png',
    ],
  },
  {
    slug: 'sabbado',
    client: 'Grupo Sabbado',
    cover: '/portfolio/sabbado/01.png',
    images: [
      '/portfolio/sabbado/01.png',
      '/portfolio/sabbado/02.png',
      '/portfolio/sabbado/03.png',
      '/portfolio/sabbado/04.png',
      '/portfolio/sabbado/05.png',
      '/portfolio/sabbado/06.png',
      '/portfolio/sabbado/07.png',
      '/portfolio/sabbado/08.png',
      '/portfolio/sabbado/09.png',
    ],
  },
  {
    slug: 'hk-midia',
    client: 'HK Mídia e Acessibilidade Ltda',
    cover: '/portfolio/hk-midia/03.png',
    images: [
      '/portfolio/hk-midia/01.png',
      '/portfolio/hk-midia/02.png',
      '/portfolio/hk-midia/03.png',
      '/portfolio/hk-midia/04.png',
      '/portfolio/hk-midia/05.png',
      '/portfolio/hk-midia/06.png',
      '/portfolio/hk-midia/07.png',
      '/portfolio/hk-midia/08.png',
    ],
  },
  {
    slug: 'escola-tem-voz',
    client: 'Motriz',
    cover: '/portfolio/escola-tem-voz/03.png',
    images: [
      '/portfolio/escola-tem-voz/01.png',
      '/portfolio/escola-tem-voz/02.png',
      '/portfolio/escola-tem-voz/03.png',
      '/portfolio/escola-tem-voz/04.png',
      '/portfolio/escola-tem-voz/05.png',
      '/portfolio/escola-tem-voz/06.png',
      '/portfolio/escola-tem-voz/07.png',
      '/portfolio/escola-tem-voz/08.png',
      '/portfolio/escola-tem-voz/09.png',
    ],
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
