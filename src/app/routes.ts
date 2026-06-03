import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { index, route } from '@react-router/dev/routes';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

function buildRouteTree(dir, basePath = '') {
  const files = readdirSync(dir);
  const node = {
    path: basePath,
    children: [],
    hasPage: false,
    isParam: false,
    isCatchAll: false,
    paramName: '',
  };

  const dirName = basePath.split('/').pop();
  if (dirName?.startsWith('[') && dirName.endsWith(']')) {
    node.isParam = true;
    const paramName = dirName.slice(1, -1);

    if (paramName.startsWith('...')) {
      node.isCatchAll = true;
      node.paramName = paramName.slice(3);
    } else {
      node.paramName = paramName;
    }
  }

  for (const file of files) {
    const filePath = join(dir, file);
    const stat = statSync(filePath);

    if (stat.isDirectory()) {
      const childPath = basePath ? `${basePath}/${file}` : file;
      const childNode = buildRouteTree(filePath, childPath);
      node.children.push(childNode);
    } else if (file === 'page.jsx') {
      node.hasPage = true;
    }
  }

  return node;
}

function generateRoutes(node) {
  const routes = [];

  if (node.hasPage) {
    const componentPath =
      node.path === '' ? `./${node.path}page.jsx` : `./${node.path}/page.jsx`;

    if (node.path === '') {
      routes.push(index(componentPath));
    } else {
      let routePath = node.path;
      const segments = routePath.split('/');
      const processedSegments = segments.map((segment) => {
        if (segment.startsWith('[') && segment.endsWith(']')) {
          const paramName = segment.slice(1, -1);
          if (paramName.startsWith('...')) {
            return '*';
          }
          return `:${paramName}`;
        }
        return segment;
      });

      routePath = processedSegments.join('/');
      routes.push(route(routePath, componentPath));
    }
  }

  for (const child of node.children) {
    routes.push(...generateRoutes(child));
  }

  return routes;
}

if (import.meta.env.DEV) {
  import.meta.glob('./**/page.jsx', {});
  if (import.meta.hot) {
    import.meta.hot.accept(() => {
      import.meta.hot?.invalidate();
    });
  }
}

const tree = buildRouteTree(__dirname);
const notFound = route('*?', './__create/not-found.tsx');
const routes = [...generateRoutes(tree), notFound];

export default routes;
