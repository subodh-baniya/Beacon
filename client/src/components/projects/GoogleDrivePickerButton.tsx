import { useState } from 'react'
import { FolderOpen } from 'lucide-react'
import { getDrivePickerToken } from '../../services/integration.service'

interface PickerDocument {
  id?: string
  name?: string
  mimeType?: string
}

interface PickerResponse {
  action: string
  docs?: PickerDocument[]
}

interface PickerView {
  setIncludeFolders(include: boolean): PickerView
  setMimeTypes(mimeTypes: string): PickerView
  setSelectFolderEnabled(enabled: boolean): PickerView
}

interface PickerInstance {
  setVisible(visible: boolean): void
}

interface PickerBuilder {
  setAppId(appId: string): PickerBuilder
  setOAuthToken(token: string): PickerBuilder
  setDeveloperKey(key: string): PickerBuilder
  addView(view: PickerView): PickerBuilder
  setCallback(callback: (response: PickerResponse) => void): PickerBuilder
  build(): PickerInstance
}

interface GooglePickerNamespace {
  DocsView: new (viewId: string) => PickerView
  PickerBuilder: new () => PickerBuilder
  ViewId: { FOLDERS: string }
  Action: { PICKED: string; CANCEL: string }
}

interface GoogleApiNamespace {
  load(name: string, callback: () => void): void
}

declare global {
  interface Window {
    gapi?: GoogleApiNamespace
    google?: { picker?: GooglePickerNamespace }
  }
}

let pickerLoadPromise: Promise<GooglePickerNamespace> | null = null

function loadGooglePicker(): Promise<GooglePickerNamespace> {
  if (window.google?.picker) return Promise.resolve(window.google.picker)
  if (!pickerLoadPromise) {
    const loadingPromise = new Promise<GooglePickerNamespace>((resolve, reject) => {
      let script = document.querySelector<HTMLScriptElement>('script[data-beacon-google-picker]')
      if (!script) {
        script = document.createElement('script')
        script.src = 'https://apis.google.com/js/api.js'
        script.async = true
        script.dataset.beaconGooglePicker = 'true'
        document.head.append(script)
      }

      script.addEventListener('error', () => reject(new Error('Google Picker could not be loaded.')), { once: true })
      script.addEventListener('load', () => {
        if (!window.gapi) {
          reject(new Error('Google API loader is unavailable.'))
          return
        }
        window.gapi.load('picker', () => {
          const picker = window.google?.picker
          if (picker) resolve(picker)
          else reject(new Error('Google Picker did not initialize.'))
        })
      }, { once: true })

      if (window.gapi) {
        window.gapi.load('picker', () => {
          const picker = window.google?.picker
          if (picker) resolve(picker)
          else reject(new Error('Google Picker did not initialize.'))
        })
      }
    })
    pickerLoadPromise = loadingPromise.catch((error: unknown) => {
      pickerLoadPromise = null
      throw error
    })
  }
  return pickerLoadPromise ?? Promise.reject(new Error('Google Picker could not be initialized.'))
}

interface GoogleDrivePickerButtonProps {
  projectId: string
  accessToken: string
  onFolderSelected: (folder: { id: string; name: string }) => void
  onError: (message: string) => void
}

function GoogleDrivePickerButton({ projectId, accessToken, onFolderSelected, onError }: GoogleDrivePickerButtonProps) {
  const [isOpening, setIsOpening] = useState(false)

  async function openPicker(): Promise<void> {
    const apiKey = import.meta.env.VITE_GOOGLE_API_KEY as string | undefined
    const appId = import.meta.env.VITE_GOOGLE_APP_ID as string | undefined
    if (!apiKey || !appId) {
      onError('Google Picker requires VITE_GOOGLE_API_KEY and VITE_GOOGLE_APP_ID configuration.')
      return
    }

    setIsOpening(true)
    try {
      const [picker, pickerToken] = await Promise.all([
        loadGooglePicker(),
        getDrivePickerToken(projectId, accessToken),
      ])
      const folderView = new picker.DocsView(picker.ViewId.FOLDERS)
        .setIncludeFolders(true)
        .setMimeTypes('application/vnd.google-apps.folder')
        .setSelectFolderEnabled(true)

      const pickerInstance = new picker.PickerBuilder()
        .setAppId(appId)
        .setOAuthToken(pickerToken)
        .setDeveloperKey(apiKey)
        .addView(folderView)
        .setCallback((response) => {
          if (response.action === picker.Action.PICKED) {
            const folder = response.docs?.[0]
            if (folder?.id) onFolderSelected({ id: folder.id, name: folder.name || folder.id })
          }
          setIsOpening(false)
        })
        .build()

      pickerInstance.setVisible(true)
    } catch (error: unknown) {
      setIsOpening(false)
      onError(error instanceof Error ? error.message : 'Could not open Google Drive Picker.')
    }
  }

  return <button type="button" disabled={isOpening} onClick={() => void openPicker()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60">
    <FolderOpen size={16} />{isOpening ? 'Opening Drive…' : 'Add Drive folder'}
  </button>
}

export default GoogleDrivePickerButton
