declare global {
  type Tree = {
    path: string;
    children: Tree[];
    hasPage: boolean;
    isParam: boolean;
    paramName: string;
    isCatchAll: boolean;
  };

  type RouteConfigEntry = import('@react-router/dev/routes').RouteConfigEntry;
}

export {};
