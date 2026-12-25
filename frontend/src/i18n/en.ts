// The keys of the texts are defined here: the other languages must have all of them.
const en = {
  'page.title': 'Book a guided tour · Museo del Codex',
  'museum.name': 'Museo del Codex',
  'museum.city': 'Rossano',
  'booking.title': 'When would you like to visit?',
  'booking.visitLanguage': 'Tour language',
  'calendar.previousMonth': 'Previous month',
  'calendar.nextMonth': 'Next month',
  'calendar.noVisitsDay': '{day}, no tours available',
  'slots.title': '{day} · available times',
  'slots.chooseDay': 'Choose a day to see the times.',
  'booking.loading': 'Loading tours…',
  'booking.unavailable': 'The service is not available at the moment. Please try again later.',
  'booking.noVisits': 'There are no tours in the chosen language in the next three months. Choose another language or contact the museum.',
  'contacts.title': 'To book, please contact the museum',
  'contacts.phone': 'Phone',
  'contacts.email': 'Email',
};

export type MessageKey = keyof typeof en;

export default en;
