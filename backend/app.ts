import cors from 'cors';
import express, { type Request, type Response } from 'express';
import type { Resultado } from '../shared/interfaces';
import { BibliotecaService } from './services/biblioteca.service';

const app = express();
const biblioteca = new BibliotecaService();

const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:4200';

app.use(
  cors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  }),
);
app.use(express.json());

// ─── Helpers HTTP ───────────────────────────────────────────────────────────

function responder<T>(res: Response, resultado: Resultado<T>, exitoStatus = 200): void {
  if (resultado.ok) {
    res.status(exitoStatus).json(resultado.data);
    return;
  }

  const statusMap = {
    NO_ENCONTRADO: 404,
    VALIDACION: 400,
    CONFLICTO: 409,
  } as const;

  res.status(statusMap[resultado.codigo] ?? 400).json({ error: resultado.error });
}

// ─── Libros ─────────────────────────────────────────────────────────────────

app.get('/libros', (req: Request, res: Response) => {
  const incluirInactivos = req.query.incluirInactivos === 'true';
  res.status(200).json(biblioteca.obtenerLibros(incluirInactivos));
});

app.get('/libros/:id', (req: Request, res: Response) => {
  responder(res, biblioteca.obtenerLibroPorId(req.params.id));
});

app.post('/libros', (req: Request, res: Response) => {
  const { titulo, autor, isbn, cantidadTotal } = req.body ?? {};

  if (!titulo || !autor || cantidadTotal === undefined) {
    res.status(400).json({
      error: 'Campos requeridos: titulo, autor, cantidadTotal',
    });
    return;
  }

  responder(res, biblioteca.crearLibro({ titulo, autor, isbn, cantidadTotal }), 201);
});

app.put('/libros/:id', (req: Request, res: Response) => {
  responder(res, biblioteca.actualizarLibro(req.params.id, req.body ?? {}));
});

app.delete('/libros/:id', (req: Request, res: Response) => {
  const fisico = req.query.fisico === 'true';

  if (fisico) {
    const resultado = biblioteca.eliminarLibroFisico(req.params.id);
    if (resultado.ok) {
      res.status(204).send();
      return;
    }
    responder(res, resultado);
    return;
  }

  responder(res, biblioteca.eliminarLibro(req.params.id));
});

// ─── Miembros ───────────────────────────────────────────────────────────────

app.get('/miembros', (req: Request, res: Response) => {
  const incluirInactivos = req.query.incluirInactivos === 'true';
  res.status(200).json(biblioteca.obtenerMiembros(incluirInactivos));
});

app.get('/miembros/:id', (req: Request, res: Response) => {
  responder(res, biblioteca.obtenerMiembroPorId(req.params.id));
});

app.post('/miembros', (req: Request, res: Response) => {
  const { nombre, email, telefono } = req.body ?? {};

  if (!nombre || !email) {
    res.status(400).json({ error: 'Campos requeridos: nombre, email' });
    return;
  }

  responder(res, biblioteca.crearMiembro({ nombre, email, telefono }), 201);
});

app.put('/miembros/:id', (req: Request, res: Response) => {
  responder(res, biblioteca.actualizarMiembro(req.params.id, req.body ?? {}));
});

app.patch('/miembros/:id/activar', (req: Request, res: Response) => {
  responder(res, biblioteca.activarMiembro(req.params.id));
});

app.patch('/miembros/:id/desactivar', (req: Request, res: Response) => {
  responder(res, biblioteca.desactivarMiembro(req.params.id));
});

// ─── Préstamos ──────────────────────────────────────────────────────────────

app.get('/prestamos', (req: Request, res: Response) => {
  const estado = req.query.estado as 'activo' | 'devuelto' | 'vencido' | undefined;
  res.status(200).json(biblioteca.obtenerPrestamos(estado));
});

app.get('/prestamos/:id', (req: Request, res: Response) => {
  responder(res, biblioteca.obtenerPrestamoPorId(req.params.id));
});

app.post('/prestamos', (req: Request, res: Response) => {
  const { libroId, miembroId, diasPrestamo } = req.body ?? {};

  if (!libroId || !miembroId) {
    res.status(400).json({ error: 'Campos requeridos: libroId, miembroId' });
    return;
  }

  responder(
    res,
    biblioteca.registrarPrestamo({ libroId, miembroId, diasPrestamo }),
    201,
  );
});

// ─── Devoluciones ───────────────────────────────────────────────────────────

app.get('/devoluciones', (_req: Request, res: Response) => {
  res.status(200).json(biblioteca.obtenerDevoluciones());
});

app.post('/devoluciones', (req: Request, res: Response) => {
  const { prestamoId, observaciones } = req.body ?? {};

  if (!prestamoId) {
    res.status(400).json({ error: 'Campo requerido: prestamoId' });
    return;
  }

  responder(
    res,
    biblioteca.registrarDevolucion({ prestamoId, observaciones }),
    201,
  );
});

// ─── Health check ───────────────────────────────────────────────────────────

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', servicio: 'biblioteca' });
});

export { app, biblioteca };

const PORT = process.env.PORT ?? 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor de biblioteca escuchando en http://localhost:${PORT}`);
  });
}
