const jsonServer = require('json-server');

const server = jsonServer.create();
const router = jsonServer.router('db.json');
const middlewares = jsonServer.defaults();

server.use(middlewares);
server.use(jsonServer.bodyParser);

const localDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const conflict = (body, excludeId) => {
  if (!body || !body.medecinId || !body.date || !body.heure) return false;

  return router.db
    .get('rendezvous')
    .value()
    .some((rdv) =>
      rdv.id !== excludeId &&
      Number(rdv.medecinId) === Number(body.medecinId) &&
      rdv.date === body.date &&
      rdv.heure === body.heure &&
      rdv.statut !== 'annule'
    );
};

const validateAppointment = (body) => {
  if (!body.date || body.date < localDate()) {
    return 'La date du rendez-vous ne peut pas être passée.';
  }
  if (!body.patientId || !body.medecinId || !body.date || !body.heure || !body.motif) {
    return 'Les informations du rendez-vous sont obligatoires.';
  }
  return null;
};

server.post('/rendezvous', (req, res, next) => {
  const validationError = validateAppointment(req.body);
  if (validationError) return res.status(400).jsonp({ message: validationError });
  if (conflict(req.body)) {
    return res.status(409).jsonp({ message: 'Créneau déjà réservé.' });
  }
  next();
});

server.patch('/rendezvous/:id', (req, res, next) => {
  const id = Number(req.params.id);
  const existing = router.db.get('rendezvous').find({ id }).value();
  if (!existing) return res.status(404).jsonp({ message: 'Rendez-vous introuvable.' });

  const merged = { ...existing, ...req.body };
  const validationError = validateAppointment(merged);
  if (validationError) return res.status(400).jsonp({ message: validationError });
  if (conflict(merged, id)) {
    return res.status(409).jsonp({ message: 'Créneau déjà réservé.' });
  }
  next();
});

server.delete('/patients/:id', (req, res, next) => {
  const id = Number(req.params.id);
  const hasAppointments = router.db
    .get('rendezvous')
    .value()
    .some((rdv) => rdv.patientId === id);

  if (hasAppointments) {
    return res.status(409).jsonp({
      message: 'Patient associé à des rendez-vous. Annulez-les avant suppression.',
    });
  }
  next();
});

server.use(router);
server.listen(3000, () => {
  console.log('JSON Server running at http://localhost:3000');
});
