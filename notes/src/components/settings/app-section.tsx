'use client'

import { RefreshCwIcon } from '@/lib/app-icons'
import { Button } from '@/components/common/button'
import { refreshInstalledApp } from '@/lib/pwa/refresh-app'
import { useUi } from '@/store/ui-context'

export function AppSection() {
  const { notify } = useUi()

  return (
    <section className="space-y-2.5">
      <h3 className="text-[13px] font-semibold text-fg">App update</h3>
      <p className="text-[12.5px] leading-relaxed text-fg-muted">
        If the screen still looks old after we ship changes — especially on a phone home-screen icon —
        use this once if the app still looks outdated. Your tasks, notes, and travel data stay on this device.
      </p>
      <Button
        size="sm"
        onClick={() => {
          notify('Refreshing the app…')
          void refreshInstalledApp()
        }}
      >
        <RefreshCwIcon size="sm" aria-hidden="true" />
        Get latest version
      </Button>
    </section>
  )
}