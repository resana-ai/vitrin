import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentMap, readMetrics } from "../agent-map";
import { parseRun } from "../ai";

function steps() {
  const parsed = parseRun({id:"r1", status:"waiting_approval", pending_approval_id:"waiting", steps:[
    { n:1,status:"ok",tool:"kadr.list_jobs",metrics:{returned:3,needs_review:8,headcount:4,total:29,person:"never",secret:1234} },
    { n:2,status:"ok",tool:"vaght.list_bookings",metrics:{returned:5,confirmed:3,cancelled:2} },
    { n:3,status:"pending_approval",tool:"core.invite_member",arguments:{email:"private@example.test"},metrics:{total:999} },
  ]});
  if (!parsed) throw new Error("missing steps");
  return parsed.steps;
}

afterEach(()=>{cleanup();vi.unstubAllGlobals();});

describe("agent work map",()=>{
  it("shows counts for the selected successful read only, never arguments or unrecognized fields",()=>{
    const items=steps();
    const network=vi.fn();
    vi.stubGlobal("fetch",network);
    render(<AgentMap steps={items} locale="en" />);
    const root=screen.getByRole("region",{name:"Agent activity"});
    const part=within(root);
    expect(part.getByText("Needs approval")).toBeTruthy();
    expect(root.textContent).not.toContain("private@example.test");
    expect(root.textContent).not.toContain("999");
    fireEvent.click(part.getByRole("button",{name:/Step 1 /i}));
    expect(part.getByText("Needs review")).toBeTruthy();
    expect(part.getByText("8")).toBeTruthy();
    expect(root.textContent).not.toContain("1234");
    fireEvent.click(part.getByRole("button",{name:/Step 2 /i}));
    expect(part.getByText("Confirmed")).toBeTruthy();
    expect(part.queryByText("Needs review")).toBeNull();
    fireEvent.click(part.getByRole("button",{name:"Needs attention"}));
    expect(part.getAllByRole("button",{name:/Step [0-9] /i})).toHaveLength(1);
    expect(network).not.toHaveBeenCalled();
  });

  it("keeps keyboard selection during polling and drops filters once issues clear",()=>{
    const items=steps();
    const view=render(<AgentMap steps={items} locale="fa"/>);
    const root=screen.getByRole("region",{name:"فعالیت دستیار"});
    const buttons=root.querySelectorAll("[data-map-step]");
    const first=buttons.item(0) as HTMLButtonElement;
    first.focus();
    fireEvent.keyDown(first,{key:"ArrowLeft"});
    expect(document.activeElement).toBe(buttons.item(1));
    expect(within(root).getByText("تأییدشده")).toBeTruthy();
    view.rerender(<AgentMap steps={items.map(s=>({...s}))} locale="fa"/>);
    expect(within(root).getByText("تأییدشده")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",{name:"نیاز به پیگیری"}));
    view.rerender(<AgentMap steps={items.map(s=>({...s,status:"ok"}))} locale="fa"/>);
    expect(root.querySelectorAll("[data-map-step]")).toHaveLength(3);
    expect(root.querySelector("[data-map-step][aria-pressed=true]")).toBeTruthy();
  });

  it("validates counters and handles unknown products",()=>{
    expect(readMetrics({returned:0,negative:-2,total:1.5,completed:"2",constructor:9,headcount:Infinity,score:80})).toEqual({returned:0});
    expect(readMetrics(null)).toEqual({});
    expect(readMetrics([12,13])).toEqual({});
    const first=steps()[0]!;
    const v=render(<AgentMap steps={[]} locale="en"/>);
    expect(v.container.firstChild).toBeNull();
    v.rerender(<AgentMap steps={[{...first,tool:"constructor.unknown"}]} locale="en"/>);
    expect(screen.getByRole("region").querySelector("svg")).toBeTruthy();
  });
});

