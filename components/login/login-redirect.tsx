'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useStudio } from '@/components/studio-provider'

export function LoginRedirect() {
  const { hydrated, account, pending } = useStudio()
  const router = useRouter()

  useEffect(() => {
    if (hydrated && account && !pending) router.replace('/studio/profile')
  }, [hydrated, account, pending, router])

  return null
}
