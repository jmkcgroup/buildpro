import { addBlocked, addVisitor, removeBlocked, setVisitorState } from "@/lib/gate-actions";
import { send } from "@/lib/strapi";
import { Card, CardTitle } from "@/components/ui/card";
import { Empty, fieldClass } from "@/components/stock/ui";

type Site = { documentId: string; name: string };
type Visitor = { documentId: string; name: string; company?: string; mobile?: string; meet?: string; time?: string; state?: string };
type Person = { documentId: string; name?: string; mobile?: string; vehicleNo?: string; reason: string };

const button = "rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground";
const PAGE = "pagination[pageSize]=100";

// Expected visitors and blocked people of one site, from the backend
export async function GateLists({ project, day, error }: { project?: string; day?: string; error?: string }) {
  let sites: Site[] = [], visitors: Visitor[] = [], blocked: Person[] = [];
  let failed = error;
  const date = day || new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  let site = project ?? "";
  try {
    sites = (await send("GET", `/projects?fields[0]=name&${PAGE}`)).data;
    if (!site && sites.length === 1) site = sites[0].documentId;
    if (site) {
      const bySite = `filters[project][documentId][$eq]=${encodeURIComponent(site)}&${PAGE}`;
      [visitors, blocked] = await Promise.all([
        send("GET", `/expected-visitors?${bySite}&filters[day][$eq]=${encodeURIComponent(date)}&sort=time:asc`).then((r) => r.data),
        send("GET", `/blocked-people?${bySite}&sort=at:desc`).then((r) => r.data),
      ]);
    }
  } catch (e) {
    failed = e instanceof Error ? e.message : "Could not load.";
  }

  const hidden = <><input type="hidden" name="project" value={site} /><input type="hidden" name="view" value={date} /></>;
  const input = (name: string, label: string, props?: React.InputHTMLAttributes<HTMLInputElement>) =>
    <input name={name} aria-label={label} placeholder={label} className={fieldClass} {...props} />;

  return (
    <div className="mb-6 space-y-4">
      {failed && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{failed}</p>}
      <form className="flex flex-wrap gap-2">
        <select name="project" aria-label="Site" defaultValue={site} className={fieldClass}>
          {sites.length !== 1 && <option value="">Select site</option>}
          {sites.map((s) => <option key={s.documentId} value={s.documentId}>{s.name}</option>)}
        </select>
        {input("day", "Day", { type: "date", defaultValue: date })}
        <button className={button}>Show</button>
      </form>
      {site && (
        <div className="grid gap-4 lg:grid-cols-2" key={`${site}-${date}`}>
          <Card className="min-w-0">
            <CardTitle title="Expected visitors" />
            {visitors.length === 0 ? <Empty text="No visitors expected on this day." /> : (
              <ul className="divide-y divide-border text-sm">
                {visitors.map((v) => (
                  <li key={v.documentId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span><b>{v.name}</b> {[v.company, v.mobile, v.meet, v.time?.slice(0, 5)].filter(Boolean).join(" · ")}</span>
                    <form action={setVisitorState} className="flex gap-2">
                      {hidden}<input type="hidden" name="id" value={v.documentId} />
                      <select key={v.state} name="state" aria-label="State" defaultValue={v.state ?? "waiting"} className={fieldClass}>
                        <option value="waiting">Waiting</option><option value="arrived">Arrived</option><option value="cancelled">Cancelled</option>
                      </select>
                      <button className={button}>Save</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <form action={addVisitor} className="mt-3 grid grid-cols-2 gap-2">
              {hidden}
              {input("name", "Name", { required: true })}{input("company", "Company")}{input("mobile", "Mobile")}{input("meet", "Whom to meet")}
              {input("purpose", "Purpose")}{input("day", "Visit day", { type: "date", defaultValue: date, required: true })}{input("time", "Time", { type: "time" })}
              <button className={button}>Add visitor</button>
            </form>
          </Card>
          <Card className="min-w-0">
            <CardTitle title="Blocked people" />
            {blocked.length === 0 ? <Empty text="Nobody is blocked on this site." /> : (
              <ul className="divide-y divide-border text-sm">
                {blocked.map((b) => (
                  <li key={b.documentId} className="flex items-center justify-between gap-2 py-2">
                    <span><b>{[b.name, b.mobile, b.vehicleNo].filter(Boolean).join(" · ")}</b>: {b.reason}</span>
                    <form action={removeBlocked}>{hidden}<input type="hidden" name="id" value={b.documentId} /><button className={button}>Remove</button></form>
                  </li>
                ))}
              </ul>
            )}
            <form action={addBlocked} className="mt-3 grid grid-cols-2 gap-2">
              {hidden}
              {input("name", "Name")}{input("mobile", "Mobile")}{input("vehicleNo", "Vehicle number")}{input("reason", "Reason", { required: true })}
              <button className={button}>Block</button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
