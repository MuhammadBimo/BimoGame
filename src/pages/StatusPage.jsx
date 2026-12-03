import { SupabaseStatus } from '@/components/SupabaseStatus'

export default function StatusPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 px-4 py-10">
      <h1 className="text-3xl">Status koneksi</h1>
      <SupabaseStatus />
    </div>
  )
}
