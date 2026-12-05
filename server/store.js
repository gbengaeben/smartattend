import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSeed } from '../src/data/seed.js'
import { normalizeData } from '../src/services/attendanceCore.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const defaultFile = path.join(here, 'data', 'attendance.json')

function resolveFile() {
  return process.env.SMARTATTEND_DATA_FILE
    ? path.resolve(process.env.SMARTATTEND_DATA_FILE)
    : defaultFile
}

function writeData(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const temp = `${file}.tmp`
  fs.writeFileSync(temp, `${JSON.stringify(data, null, 2)}\n`)
  fs.renameSync(temp, file)
}

function readData(file) {
  try {
    return normalizeData(JSON.parse(fs.readFileSync(file, 'utf8')))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    const seed = normalizeData(createSeed())
    writeData(file, seed)
    return seed
  }
}

export function createStore() {
  const file = resolveFile()

  return {
    file,

    load() {
      return readData(file)
    },

    run(mutator, ...args) {
      const current = readData(file)
      const { data: next, value } = mutator(current, ...args)

      if (next !== current) {
        writeData(file, next)
      }

      return value
    },

    reset() {
      const seed = normalizeData(createSeed())
      writeData(file, seed)
      return seed
    }
  }
}
