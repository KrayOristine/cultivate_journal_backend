import {createConnection} from '@config/database'
import { EventScheduler } from '@workers/scheduler.base'

async function main() {
  process.on('message', async msg => {
    if (typeof msg !== "string") return;

    if (msg === "start"){
      const table        = process.env.TABLE!
      const archiveTable = process.env.ARCHIVE_TABLE!

      if (!table || !archiveTable) {
        console.error('TABLE and ARCHIVE_TABLE env vars are required')
        process.exit(1)
      }

      const scheduler = new EventScheduler(createConnection(), process.env.TABLE!, process.env.ARCHIVE_TABLE!)
      await scheduler.start()
      console.log(`Scheduler worker for "${table}" started`)

      for (const sig of ['SIGINT', 'SIGTERM'] as const) {
        process.removeAllListeners(sig);
        process.once(sig, async () => {
          console.log(`Worker for "${table}" shutting down…`)
          await scheduler.shutdown()
          process.exit(0)
        })
      }
    }
  })

  for (const sig of ['SIGINT', 'SIGTERM'] as const) {
    process.once(sig, async () => {
      console.log(`Worker that havent initialized shutting down...`)
      process.exit(0)
    })
  }

}

main().catch(err => {
  console.error('Fatal in worker.ts:', err)
  process.exit(1)
})
