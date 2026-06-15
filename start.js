import { createServer } from 'vite'
import react from '@vitejs/plugin-react'

async function start() {
  const server = await createServer({
    configFile: false,
    plugins: [react()],
    root: process.cwd(),
    server: {
      port: 5173
    }
  })
  await server.listen()
  server.printUrls()
}

start().catch((e) => {
  console.error('Error starting server:', e)
  process.exit(1)
})
