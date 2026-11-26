const { port, env } = require('./src/config/env');
const connectDB = require('./src/config/db');

const start = async () => {
  try {
    await connectDB();
    const app = require('./src/app'); // se carga después de conectar (la sesión usa la base)
    app.listen(port, () => console.log(`Web (${env}) en http://localhost:${port}`));
  } catch (err) {
    console.error('No se pudo iniciar la web:', err.message);
    process.exit(1);
  }
};

start();