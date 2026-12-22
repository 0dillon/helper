import type { Role } from "@/lib/accounts";

export function RoleChoice({ legend, value }: { legend: string; value: Role }) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-1.5 p-0">{legend}</legend>
      <div className="switch">
        <div>
          <input type="radio" name="role" id="role-sponsor" value="sponsor" defaultChecked={value === "sponsor"} />
          <label htmlFor="role-sponsor">Sponsor</label>
        </div>
        <div>
          <input type="radio" name="role" id="role-requester" value="requester" defaultChecked={value === "requester"} />
          <label htmlFor="role-requester">Get sponsored</label>
        </div>
      </div>
      <p className="help mt-1.5">You can do both at any time. This only sets your first page.</p>
    </fieldset>
  );
}
