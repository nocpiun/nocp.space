import { Info, Lightbulb, ShieldAlert, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./alert";

interface CalloutProps {
  title?: string
}

export function InfoCallout({ children, title = "Info" }: React.PropsWithChildren & CalloutProps) {
  return (
    <Alert className="callout">
      <Info />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {children}
      </AlertDescription>
    </Alert>
  );
}

export function TipCallout({ children, title = "提示" }: React.PropsWithChildren & CalloutProps) {
  return (
    <Alert className="callout bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-0">
      <Lightbulb className="stroke-blue-900 dark:stroke-blue-400"/>
      <AlertTitle className="text-blue-900 dark:text-foreground">{title}</AlertTitle>
      <AlertDescription className="text-foreground">
        {children}
      </AlertDescription>
    </Alert>
  );
}

export function WarningCallout({ children, title = "注意" }: React.PropsWithChildren & CalloutProps) {
  return (
    <Alert className="callout bg-amber-100 border-yellow-300 dark:bg-yellow-950/80 dark:border-yellow-900">
      <TriangleAlert className="stroke-yellow-900 dark:stroke-yellow-500"/>
      <AlertTitle className="text-yellow-900 dark:text-foreground">{title}</AlertTitle>
      <AlertDescription className="text-foreground">
        {children}
      </AlertDescription>
    </Alert>
  );
}

export function ErrorCallout({ children, title = "警告" }: React.PropsWithChildren & CalloutProps) {
  return (
    <Alert className="callout bg-red-100 border-red-300 dark:bg-red-950 dark:border-red-900">
      <ShieldAlert className="stroke-red-900 dark:stroke-red-700"/>
      <AlertTitle className="text-red-900 dark:text-foreground">{title}</AlertTitle>
      <AlertDescription className="text-foreground">
        {children}
      </AlertDescription>
    </Alert>
  );
}
