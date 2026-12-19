import { redirect } from "next/navigation";
import AdminNav from "@/components/AdminNav";
import Pic from "@/components/Pic";
import { getViewer } from "@/lib/supabase/server";
import { getCategories, getSiteSettings } from "@/lib/data";
import { saveCategoryImage, saveSiteImage } from "../content-actions";

function ImageForm({ action, hidden, src, kind, title }: {
  action: (fd: FormData) => Promise<void>; hidden: Record<string, string>; src: string | null | undefined; kind: string; title: string;
}) {
  return (
    <form action={action} className="bg-card rounded-[22px] p-4 flex flex-col gap-3">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="font-extrabold text-ink">{title}</div>
      <Pic src={src} kind={kind} alt={title} className="w-full aspect-[2/1] rounded-xl" />
      <div className="text-xs text-muted">{src ? "Vlastní fotka" : "Ilustrační obrázek"}</div>
      <input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif" className="text-sm" aria-label={`Fotka: ${title}`} />
      {src && <label className="text-sm flex gap-2 items-center"><input type="checkbox" name="remove" /> Vrátit ilustraci</label>}
      <button className="btn">Uložit</button>
    </form>
  );
}

export default async function AdminContent() {
  const viewer = await getViewer();
  if (!viewer.isAdmin) redirect("/");
  const [site, categories] = await Promise.all([getSiteSettings(), getCategories()]);
  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h1 className="h-display text-5xl">Obrázky webu</h1>
        <AdminNav current="/admin/obsah" />
        <p className="text-muted text-sm">Nahrajte fotky ze zakázek. Doporučený poměr stran 2 : 1, šířka aspoň 1600 px, max. 10 MB.</p>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="h-display text-3xl">Úvod a povrchy</h2>
        <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
          <ImageForm action={saveSiteImage} hidden={{ field: "hero_image_url" }} src={site?.hero_image_url} kind="hero" title="Úvodní fotka" />
          <ImageForm action={saveSiteImage} hidden={{ field: "surface_strechy_image_url" }} src={site?.surface_strechy_image_url} kind="strechy" title="Střechy" />
          <ImageForm action={saveSiteImage} hidden={{ field: "surface_fasady_image_url" }} src={site?.surface_fasady_image_url} kind="fasady" title="Fasády" />
          <ImageForm action={saveSiteImage} hidden={{ field: "surface_dlazby_image_url" }} src={site?.surface_dlazby_image_url} kind="dlazby" title="Dlažby" />
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="h-display text-3xl">Kategorie</h2>
        <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
          {categories.map((c) => (
            <ImageForm key={c.id} action={saveCategoryImage} hidden={{ id: c.id }} src={c.image_url} kind={c.slug} title={c.name} />
          ))}
        </div>
      </section>
    </div>
  );
}
