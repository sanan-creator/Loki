export const ACTION_POLICIES = Object.freeze({
  'task.list': 'read', 'routine.list': 'read', 'calendar.read': 'read',
  'analysis.run': 'read', 'task.create': 'confirm', 'task.update': 'confirm',
  'task.complete': 'confirm', 'task.delete': 'strong-confirm',
  'routine.create': 'confirm', 'routine.update': 'confirm',
  'routine.delete': 'strong-confirm'
});

export class PermissionManager {
  constructor({ confirm = async () => false, strongConfirm = async () => false } = {}) {
    this.confirm = confirm;
    this.strongConfirm = strongConfirm;
  }
  policy(action) { return ACTION_POLICIES[action] ?? 'deny'; }
  async authorize(action, payload, context = {}) {
    const policy = this.policy(action);
    if (policy === 'read') return { allowed: true, policy };
    if (policy === 'confirm') return { allowed: !!(await this.confirm({ action, payload, context })), policy };
    if (policy === 'strong-confirm') return { allowed: !!(await this.strongConfirm({ action, payload, context })), policy };
    return { allowed: false, policy: 'deny' };
  }
}
