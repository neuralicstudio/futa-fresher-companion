// Building photos for FUTA's 10 schools (780x400 WebP banners in /images/faculty/).
export type FacultyPhoto = {
  src: string;
  alt: string;
};

export const FACULTY_PHOTOS: Record<string, FacultyPhoto> = {
  SAAT: {
    src: '/images/faculty/saat.webp',
    alt: 'School of Agriculture and Agricultural Technology building',
  },
  SBMS: {
    src: '/images/faculty/sbms.webp',
    alt: 'School of Basic Medical Sciences building',
  },
  SOC: {
    src: '/images/faculty/soc.webp',
    alt: 'School of Computing building',
  },
  SESE: {
    src: '/images/faculty/sese.webp',
    alt: 'School of Electrical and Systems Engineering building',
  },
  SIMME: {
    src: '/images/faculty/simme.webp',
    alt: 'School of Infrastructural, Minerals and Manufacturing Engineering building',
  },
  SEET: {
    src: '/images/faculty/sese.webp',
    alt: 'School of Engineering and Engineering Technology building',
  },
  SEMS: {
    src: '/images/faculty/sems.webp',
    alt: 'School of Earth and Mineral Sciences building',
  },
  SET: {
    src: '/images/faculty/set.webp',
    alt: 'School of Environmental Technology building',
  },
  SLIT: {
    src: '/images/faculty/slit.webp',
    alt: 'School of Logistics and Innovation Technology building',
  },
  SLS: {
    src: '/images/faculty/sls.webp',
    alt: 'School of Life Sciences building',
  },
  SPS: {
    src: '/images/faculty/sps.webp',
    alt: 'School of Physical Sciences building',
  },
};
