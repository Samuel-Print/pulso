// Contenido estático de la página de Ayuda (el backend aún no tiene módulo de ayuda).
// Para agregar una pregunta basta con sumar un objeto a HELP_FAQS con el id de su tema.

export type HelpTopicId =
  | 'cuenta'
  | 'registro'
  | 'edicion'
  | 'habilitar'
  | 'plataformas'
  | 'informacion'
  | 'sistema';

export interface HelpTopic {
  id: HelpTopicId;
  // Número que se muestra en la esquina de la tarjeta (01, 02...)
  number: string;
  title: string;
  description: string;
}

export interface HelpFaq {
  id: string;
  topic: HelpTopicId;
  question: string;
  answer: string;
}

export const HELP_TOPICS: HelpTopic[] = [
  { id: 'cuenta', number: '01', title: 'Cuenta de usuario', description: 'Registro, ingreso y tus datos.' },
  { id: 'registro', number: '02', title: 'Registro de establecimientos', description: 'Crea un negocio paso a paso.' },
  { id: 'edicion', number: '03', title: 'Edición de establecimientos', description: 'Cambia datos, horario y canales.' },
  { id: 'habilitar', number: '04', title: 'Habilitar y deshabilitar', description: 'Muestra u oculta un negocio.' },
  { id: 'plataformas', number: '05', title: 'Plataformas de venta', description: 'Rappi, WhatsApp, Instagram y web.' },
  { id: 'informacion', number: '06', title: 'Manejo de información', description: 'Cómo se protegen tus datos.' },
  { id: 'sistema', number: '07', title: 'Uso general del sistema', description: 'Mapa, filtros y navegación.' },
];

export const HELP_FAQS: HelpFaq[] = [
  {
    id: 'registrar-negocio',
    topic: 'registro',
    question: '¿Cómo registro mi negocio?',
    answer:
      'Entra a Mis negocios y toca “Registrar negocio”. Completa nombre, categoría, dirección, horario, estado y canales de venta, y guarda.',
  },
  {
    id: 'cambiar-estado',
    topic: 'edicion',
    question: '¿Cómo cambio mi estado (pulso)?',
    answer:
      'Entra a Mis negocios, abre el negocio y cambia su estado (por ejemplo, funcionando normal, solo domicilios o cerrado temporalmente). El cambio se refleja en el mapa y en el listado.',
  },
  {
    id: 'deshabilitar-habilitar',
    topic: 'habilitar',
    question: '¿Cómo deshabilito o habilito un negocio?',
    answer:
      'En Mis negocios usa el interruptor de la columna de acciones. Un negocio deshabilitado deja de aparecer en el listado y en el mapa, y puedes habilitarlo de nuevo cuando quieras.',
  },
  {
    id: 'editar-ajenos',
    topic: 'edicion',
    question: '¿Puedo editar negocios de otra persona?',
    answer:
      'No. Cada comerciante solo puede ver y editar los negocios que registró. En Explorar negocios puedes consultar los de otros, pero solo en modo lectura.',
  },
  {
    id: 'crear-cuenta',
    topic: 'cuenta',
    question: '¿Cómo creo mi cuenta?',
    answer:
      'Desde la pantalla de ingreso elige crear cuenta, completa tus datos y acepta los términos y la política de datos. Después podrás ingresar con tu correo y contraseña.',
  },
  {
    id: 'recuperar-contrasena',
    topic: 'cuenta',
    question: '¿Qué hago si olvidé mi contraseña?',
    answer:
      'En la pantalla de ingreso toca “Recuperar contraseña” y sigue los pasos con tu correo registrado.',
  },
  {
    id: 'cambiar-datos',
    topic: 'cuenta',
    question: '¿Cómo cambio mis datos personales?',
    answer:
      'Entra a Mi cuenta, edita tu nombre, correo o teléfono y guarda. El tipo y el número de documento no se pueden modificar.',
  },
  {
    id: 'cambiar-horario',
    topic: 'edicion',
    question: '¿Cómo cambio el horario o la dirección de mi negocio?',
    answer:
      'Abre el negocio desde Mis negocios, toca editar, modifica los datos que necesites y guarda los cambios.',
  },
  {
    id: 'agregar-canales',
    topic: 'plataformas',
    question: '¿Cómo agrego Rappi, WhatsApp o Instagram?',
    answer:
      'Ve a Canales de venta, pega el enlace o número de cada plataforma y guarda. Estos botones aparecen en el perfil de tu negocio para que la gente te pida por ahí.',
  },
  {
    id: 'proteccion-datos',
    topic: 'informacion',
    question: '¿Cómo se protegen mis datos?',
    answer:
      'Tus datos se usan solo para operar Pulso y se tratan según la política de datos personales. Puedes consultarla completa en la sección de privacidad.',
  },
  {
    id: 'usar-mapa',
    topic: 'sistema',
    question: '¿Cómo uso el mapa y los filtros?',
    answer:
      'En Explorar negocios puedes buscar por nombre y filtrar por estado o categoría. En el mapa, cada punto muestra el estado actual del negocio.',
  },
];
