import {
  CheckCircleSolid,
  CompassSolid,
  GraduationCapSolid,
  NetworkSolid,
  WarningTriangleSolid,
} from "iconoir-react";
import type { HomeIconName } from "./home-data";

type HomeIconProps = {
  name: HomeIconName;
  size?: number;
  className?: string;
};

export default function HomeIcon({
  name,
  size = 30,
  className = "",
}: HomeIconProps) {
  const iconProps = {
    width: size,
    height: size,
    strokeWidth: 1.7,
    "aria-hidden": true as const,
    className,
  };

  switch (name) {
    case "compass":
      return <CompassSolid {...iconProps} />;
    case "cap":
      return <GraduationCapSolid {...iconProps} />;
    case "warning":
      return <WarningTriangleSolid {...iconProps} />;
    case "network":
      return <NetworkSolid {...iconProps} />;
    case "check":
      return <CheckCircleSolid {...iconProps} />;
  }
}
