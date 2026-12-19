import type { LucideIcon } from "lucide-react";
import {
  Github,
  Linkedin,
  Mail,
  Cloud,
  Box,
  MessagesSquare,
  Clipboard,
} from "lucide-react";

export const github = "https://github.com/AriaGomes";
const email = "aria.gomes00@gmail.com";
export const projects: [
  title: string,
  description: string,
  stack: string,
  repository: string,
  icon: LucideIcon,
][] = [
  [
    "asciiPlayground",
    "An interactive 3D ASCII renderer.",
    "Three.js · Leva",
    "asciiPlayground",
    Box,
  ],
  [
    "PicoPaste",
    "A self-hosted code sharing app.",
    "React · Express · MongoDB",
    "pico-paste",
    Clipboard,
  ],
  [
    "Socket Chat",
    "Real-time chat built with Socket.IO.",
    "React · TypeScript · Socket.IO",
    "socket-chat",
    MessagesSquare,
  ],
  [
    "Unraid Cloudflared Tunnel",
    "Run a Cloudflare Tunnel on Unraid with Docker.",
    "Unraid · Docker · Shell",
    "Unraid-Cloudflared-Tunnel",
    Cloud,
  ],
];

export const channels: [name: string, url: string, icon: LucideIcon][] = [
  ["GitHub", github, Github],
  ["LinkedIn", "https://www.linkedin.com/in/aria-gomes", Linkedin],
  ["Email", "mailto:" + email, Mail],
];
