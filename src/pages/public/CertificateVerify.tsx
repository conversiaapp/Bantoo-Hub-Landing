import { useState, type FormEvent } from "react";
import { Award, ShieldCheck, ShieldX } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { Button, Card, DetailList, Input, PageHeader, Spinner } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { fmtDate } from "@/lib/format";

interface Verified {
  certificate_number: string;
  name: string;
  role: string;
  achievement: string | null;
  event_name: string | null;
  issued_at: string;
}

export default function CertificateVerify() {
  const { number } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(number ?? "");
  const { data, loading, error } = useApi<{ data: Verified }>(number ? `/public/certificates/${encodeURIComponent(number)}` : null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (input.trim()) navigate(`/certificates/${input.trim().toUpperCase()}`);
  };

  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <PageHeader title="Verifikasi sertifikat" subtitle="Masukkan nomor sertifikat yang tercetak di dokumen." />
      <form onSubmit={submit} className="flex gap-2">
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="CERT-2026-XXXXXX" />
        <Button type="submit" icon={<Award size={16} />}>
          Cek
        </Button>
      </form>
      {number &&
        (loading ? (
          <Spinner />
        ) : data?.data ? (
          <Card>
            <div className="mb-4 flex items-center gap-3 text-success">
              <ShieldCheck size={28} />
              <div>
                <p className="font-semibold">Sertifikat valid</p>
                <p className="text-xs text-body">Diterbitkan oleh penyelenggara melalui Bantoo Hub.</p>
              </div>
            </div>
            <DetailList
              items={[
                ["Nomor", data.data.certificate_number],
                ["Nama", data.data.name],
                ["Peran", data.data.role],
                ["Prestasi", data.data.achievement],
                ["Kegiatan", data.data.event_name],
                ["Terbit", fmtDate(data.data.issued_at, "long")],
              ]}
            />
          </Card>
        ) : (
          error && (
            <Card>
              <div className="flex items-center gap-3 text-danger">
                <ShieldX size={28} />
                <div>
                  <p className="font-semibold">Sertifikat tidak ditemukan</p>
                  <p className="text-xs text-body">Periksa kembali nomor sertifikat, atau sertifikat belum diterbitkan.</p>
                </div>
              </div>
            </Card>
          )
        ))}
    </div>
  );
}
