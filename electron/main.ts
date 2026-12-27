import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import { connect, testConnection, loadConfig, saveConfig, isConnected, DBConfig} from './db/connection'
import { initSchema } from './db/schema'
import { registerFeatureHandlers } from './db/handlers/features'
import { registerTaskHandlers } from './db/handlers/tasks'
import { registerSubtaskHandlers } from './db/handlers/substasks'
import { registerScratchNoteHandlers } from './db/handlers/scratch_notes'
import { registerAttachmentHandlers } from './db/handlers/attachments'
import { registerLinkHandlers } from './db/handlers/links'
import { registerPropertyHandlers } from './db/handlers/properties'
import { registerFlowchartHandlers } from './db/handlers/flowcharts'
import { registerNoteHandlers } from './db/handlers/notes'
import { registerLearningFieldsHandlers } from './db/handlers/learning/fields'
import { registerLearningTopicHandlers } from './db/handlers/learning/topics'
import { registerLearningSubtopicHandlers } from './db/handlers/learning/subtopics'
import { registerLearningNoteHandlers } from './db/handlers/learning/notes'
import { registerLearningLinkHandlers } from './db/handlers/learning/links'
import { registerLearningAttachmentHandlers } from './db/handlers/learning/attachments'
import { registerLearningFlowchartHandlers } from './db/handlers/learning/flowcharts'
import { registerLearningChecklistHandlers } from './db/handlers/learning/checklist'
import { registerFlowchartCanvasHandlers } from './db/handlers/flowchart-canvases'
import { registerJournalHandlers } from './db/handlers/journal/entries'
import { registerGoalHandlers } from './db/handlers/goals'

let mainWindow: BrowserWindow | null = null

// The connection attempt made at launch; config:get waits for it
let startup: Promise<void> = Promise.resolve()

async function connectSaved() {
    const config = loadConfig()
    if(!config) return
    try {
        await connect(config)
        await initSchema()
    } catch (err) {
        // the renderer will show the connection screen
        console.error('Could not connect at startup:', (err as Error).message)
    }
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 900,
        minHeight: 600,
        resizable: true,
        title: 'MyTasks',
        titleBarStyle: 'hiddenInset',
        trafficLightPosition: {x: 16, y: 16},
        backgroundColor: '#F8F5EF',
        webPreferences: {
            preload: path.join(__dirname, '../preload/index.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    })

    if(!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
        mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
        mainWindow.webContents.openDevTools({mode: 'detach'})
    } else {
        mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
    }
}

// Register all IPC handlers
function registerHandlers() {
    registerFeatureHandlers()
    registerAttachmentHandlers()
    registerFlowchartHandlers()
    registerJournalHandlers()
    registerNoteHandlers()
    registerLinkHandlers()
    registerTaskHandlers()
    registerSubtaskHandlers()
    registerScratchNoteHandlers()
    registerPropertyHandlers()
    registerLearningAttachmentHandlers()
    registerLearningFieldsHandlers()
    registerLearningFlowchartHandlers()
    registerLearningLinkHandlers()
    registerLearningNoteHandlers()
    registerLearningTopicHandlers()
    registerLearningSubtopicHandlers()
    registerLearningChecklistHandlers()
    registerFlowchartCanvasHandlers()
    registerGoalHandlers()

    // Config handlers
    ipcMain.handle('config:get', async() =>{
        await startup
        const config = loadConfig()
        const connected = isConnected()
        return {config, connected}
    })
    
    ipcMain.handle('config:test', async(_, config: DBConfig) => {
        try {
            await testConnection(config)
            return { success: true}
        } catch(err) {
            return { success:false, error: (err as Error).message}
        }
    })
    
    ipcMain.handle('config:save', async(_, config: DBConfig) => {
        try {
            await connect(config)
            await initSchema()
            saveConfig(config)
            return { success: true }
        } catch (err) {
            return { success: false, error: (err as Error).message}
        }
    })
}

app.whenReady().then(() => {
    registerHandlers()
    startup = connectSaved()
    createWindow()

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
})

