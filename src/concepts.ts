import labels from './concept-labels.json'

export function conceptLabel(id: string): string {
  return Object.hasOwn(labels, id) ? labels[id as keyof typeof labels] : 'Невідоме поняття'
}
