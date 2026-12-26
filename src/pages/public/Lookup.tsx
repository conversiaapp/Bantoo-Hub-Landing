import { useState, type FormEvent } from "react";
import { BadgeCheck, ReceiptText, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button, Card, Field, Input, PageHeader } from "@/components/ui";

const KINDS = [
  { id: "order", label: "Pesanan tiket", icon: ReceiptText, placeholder: "ORD-XXXXXXXX", path: "/orders" },
  { id: "registration", label: "Pendaftaran kompetisi", icon: Trophy, placeholder: "REG-XXXXXXXX", path: "/registrations" },
  { id: "membership", label: "Membership", icon: BadgeCheck, placeholder: "MBR-XXXXXXXX", path: "/memberships" },
] as const;

export default function Lookup() {
  const navigate = useNavigate();
  const [kind, setKind] = useState<(typeof KINDS)[number]>(KINDS[0]);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate(`${kind.path}/${code.trim().toUpperCase()}?email=${encodeURIComponent(email.trim().toLowerCase())}`);
  };

  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <PageHeader title="Cek status" subtitle="Masukkan kode dan email yang dipakai saat mendaftar. Sudah punya akun? Semua tersimpan di menu Akun." />
      <Card>
        <div className="mb-5 grid grid-cols-3 gap-2">
          {KINDS.map((k) => (
            <button key={k.id} type="button" onClick={() => setKind(k)} className={`flex flex-col items-center gap-1.5 rounded-lg border px-2 py-3 text-xs font-semibold transition ${kind.id === k.id ? "border-brand bg-brand/5 text-brand" : "border-line text-body hover:border-line-strong"}`}>
              <k.icon size={20} /> {k.label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Kode" required>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder={kind.placeholder} required />
          </Field>
          <Field label="Email" required>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required />
          </Field>
          <Button type="submit" className="w-full">
            Cek sekarang
          </Button>
        </form>
      </Card>
    </div>
  );
}
