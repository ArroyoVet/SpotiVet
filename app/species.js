// Estudios verificados en PubMed (dic 2026). Ninguno prueba que 432 Hz relaje a perros, gatos,
// conejos, hámsters ni serpientes: se muestra el estudio más cercano y se dice por qué es indirecto.

const GUEGUEN = {
  cite: 'Gueguen L. et al. (2023). Animals 13(18):2970',
  doi: '10.3390/ani13182970',
  finding: 'Caballos: una mezcla de frecuencias (incluida la afinación 432 Hz) redujo conductas de estrés y aumentó el descanso.',
  closeness: 'Otra especie; 432 Hz no se probó por separado.',
};
const RUSSO = {
  cite: 'Russo C. et al. (2021). Int J Dev Neurosci 81(2):151-158',
  doi: '10.1002/jdn.10084',
  finding: 'Ratas: música a 432 Hz en el periparto aumentó peso y expresión de ghrelina en las crías.',
  closeness: 'Roedor; mide metabolismo, no relajación.',
};
const BIDARI = {
  cite: 'Bidari S. et al. (2023). Int J Dev Neurosci 83(6):546-551',
  doi: '10.1002/jdn.10285',
  finding: 'Ratones: música a 432 Hz durante la gestación mejoró los reflejos motores de las crías.',
  closeness: 'Misma especie; mide desarrollo motor, no relajación.',
};

export const SPECIES = [
  {
    id: 'perro', name: '🐶 Perro', hz: '432 Hz', studies: [GUEGUEN, {
      cite: 'Bowman A. et al. (2017). Physiol Behav 171:207-215',
      doi: '10.1016/j.physbeh.2017.01.024',
      finding: 'Perros en caniles: con música pasaron más tiempo echados; soft rock y reggae subieron la variabilidad cardíaca (menos estrés).',
      closeness: 'Misma especie; compara géneros, no afinación.',
    }],
  },
  {
    id: 'gato', name: '🐱 Gato', hz: '432 Hz', studies: [GUEGUEN, {
      cite: 'Hampton A. et al. (2020). J Feline Med Surg 22(2):122-128',
      doi: '10.1177/1098612X19828131',
      finding: 'Gatos en consulta: la música compuesta para gatos bajó el puntaje de estrés y de manejo frente a silencio y música clásica.',
      closeness: 'Misma especie; compara tipo de música, no afinación.',
    }],
  },
  { id: 'conejo', name: '🐰 Conejo', hz: '432 Hz', studies: [GUEGUEN], note: 'No se encontraron estudios de música en conejos.' },
  { id: 'hamster', name: '🐹 Hámster', hz: '432 Hz', studies: [RUSSO, BIDARI], note: 'No se encontraron estudios de música en hámsters; se citan otros roedores.' },
  { id: 'raton', name: '🐭 Ratón', hz: '432 Hz', studies: [BIDARI, RUSSO] },
  {
    id: 'serpiente', name: '🐍 Ofidio', hz: 'No aplica', studies: [{
      cite: 'Christensen C.B. et al. (2012). J Exp Biol 215(2):331-342',
      doi: '10.1242/jeb.062539',
      finding: 'Pitones: casi no oyen el sonido del aire; perciben vibraciones, con máxima sensibilidad entre 80 y 160 Hz.',
      closeness: 'Explica la audición; no evalúa música.',
    }], note: 'La afinación de una canción no le llega a una serpiente: evita graves fuertes y vibraciones en el terrario.',
  },
  { id: 'nac', name: '🦔 Otros NAC', hz: '432 Hz', studies: [GUEGUEN], note: 'No se encontraron estudios de música en hurones, erizos, cobayos ni aves de compañía.' },
];
