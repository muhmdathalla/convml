const scripts = new Map();
export function load(name) {
  if (!scripts.has(name))
    scripts.set(
      name,
      new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = '/vendor/' + name + '.js';
        script.onload = resolve;
        script.onerror = () => {
          scripts.delete(name);
          reject(Error('Could not load ' + name + '. Please retry.'));
        };
        document.head.append(script);
      }),
    );
  return scripts.get(name);
}
