import { Sql } from 'postgres'
import { clearTimeout, setTimeout } from 'node:timers'

export class EventScheduler {
  private timer?: NodeJS.Timeout
  private watchdog?: NodeJS.Timeout

  constructor(
    private sql: Sql,
    private readonly table: string,
    private readonly archiveTable: string,
    private readonly watchdogIntervalMs = 30_000
  ) {}

  /** Bootstraps on startup: archive overdue, then schedule next */
  public async start(): Promise<void> {
    await this.processDueEvents()
    this.startWatchdog()
  }

  /** Call when a row in `table` is inserted/updated */
  public async notifyChange(): Promise<void> {
    await this.processDueEvents()
  }

  /** Archive all rows with end_at ≤ now(), then schedule next batch */
  private async processDueEvents(): Promise<void> {
    try {
      await this.sql.begin(async tx => {
        await tx.unsafe(`
          INSERT INTO "${this.archiveTable}" (id, start_at, end_at)
          SELECT id, start_at, end_at
            FROM "${this.table}"
           WHERE end_at <= now()
        `)
        await tx.unsafe(`
          DELETE FROM "${this.table}"
           WHERE end_at <= now()
        `)
      })

      console.log(`[${this.table}] Archived overdue rows @ ${new Date().toISOString()}`)
    } catch (err) {
      console.error(`[${this.table}] Archive failed:`, err)
    } finally {
      await this.scheduleNextBatch()
    }
  }

  /** Find the next future end_at, clear old timer, set a new one */
  private async scheduleNextBatch(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = undefined
    }

    const result = await this.sql.unsafe<{ next_end_at: Date | null }[]>(`
      SELECT MIN(end_at) AS next_end_at
        FROM "${this.table}"
       WHERE end_at > now()
    `)
    const nextAt = result[0]?.next_end_at

    if (!nextAt) {
      console.log(`[${this.table}] No upcoming events`)
      return
    }

    const delay = Math.max(nextAt.getTime() - Date.now(), 0)
    this.timer = setTimeout(() => this.processDueEvents(), delay)
    console.log(
      `[${this.table}] Scheduled next archive @ ${nextAt.toISOString()} (in ${delay} ms)`
    )
  }

  /** Periodic sweep to catch missed deadlines or timer drift */
  private startWatchdog(): void {
    if (this.watchdog) return
    this.watchdog = setInterval(() => {
      console.log(`[${this.table}] Watchdog sweep @ ${new Date().toISOString()}`)
      this.processDueEvents().catch(err =>
        console.error(`[${this.table}] Watchdog error:`, err)
      )
    }, this.watchdogIntervalMs)
  }

  /** Clear timers and close the DB connection cleanly */
  public async shutdown(): Promise<void> {
    if (this.timer) clearTimeout(this.timer)
    if (this.watchdog) clearInterval(this.watchdog)
    await this.sql.end({ timeout: 5_000 })
    console.log(`[${this.table}] Scheduler shut down`)
  }
}
