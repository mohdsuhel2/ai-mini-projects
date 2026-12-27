'use client'

import { RefreshCwIcon } from '@/lib/app-icons'
import { Button } from '@/components/common/button'
import { refreshInstalledApp } from '@/lib/pwa/refresh-app'
import { useAuth } from '@/store/auth-context'
import { useUi } from '@/store/ui-context'
import { Button as Btn } from '@/components/common/button'

export function AppSection() {
  const { notify } = useUi()
  const { cloudEnabled, user, logout } = useAuth()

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

      {cloudEnabled && user && (
        <div className="mt-4 rounded-xl border border-card-line bg-bg-sunk/60 p-3">
          <p className="text-[12.5px] font-medium text-fg">Signed in</p>
          <p className="mt-0.5 text-[13px] text-fg-muted">{user.phoneMasked}</p>
          <Btn size="sm" variant="ghost" className="mt-2" onClick={() => logout()}>
            Sign out
          </Btn>
        </div>
      )}
    </section>
  )
}