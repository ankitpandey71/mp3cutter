import type { ReactNode } from "react";

interface ToolWorkspaceProps {
  children: ReactNode;
  /** Sidebar content; without it the tool takes the full column instead of leaving a gap */
  aside?: ReactNode;
}

/** The loaded-file layout shared by every tool. */
const ToolWorkspace = ({ children, aside }: ToolWorkspaceProps) =>
  aside ? (
    <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
      <aside className="flex flex-col gap-4">{aside}</aside>
    </div>
  ) : (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-5">{children}</div>
  );

export default ToolWorkspace;
