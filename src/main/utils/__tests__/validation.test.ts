import {
    validatePort,
    validateDatabase,
    validateName,
    validateHost,
    validateClusterNodes,
    validateConnectionConfig,
    ValidationError,
} from '../validation';
import { ConnectionMode } from '../../../types/connection.types';

describe('Validation Utils', () => {
    describe('validatePort', () => {
        it('should accept valid ports', () => {
            expect(() => validatePort(6379)).not.toThrow();
            expect(() => validatePort(1)).not.toThrow();
            expect(() => validatePort(65535)).not.toThrow();
        });

        it('should reject invalid ports', () => {
            expect(() => validatePort(0)).toThrow(ValidationError);
            expect(() => validatePort(65536)).toThrow(ValidationError);
            expect(() => validatePort(-1)).toThrow(ValidationError);
            expect(() => validatePort(1.5)).toThrow(ValidationError);
        });
    });

    describe('validateDatabase', () => {
        it('should accept valid database indices', () => {
            expect(() => validateDatabase(0)).not.toThrow();
            expect(() => validateDatabase(15)).not.toThrow();
            expect(() => validateDatabase(8)).not.toThrow();
        });

        it('should reject invalid database indices', () => {
            expect(() => validateDatabase(-1)).toThrow(ValidationError);
            expect(() => validateDatabase(16)).toThrow(ValidationError);
            expect(() => validateDatabase(1.5)).toThrow(ValidationError);
        });
    });

    describe('validateName', () => {
        it('should accept valid names', () => {
            expect(() => validateName('My Connection')).not.toThrow();
            expect(() => validateName('localhost')).not.toThrow();
        });

        it('should reject invalid names', () => {
            expect(() => validateName('')).toThrow(ValidationError);
            expect(() => validateName('   ')).toThrow(ValidationError);
            expect(() => validateName('a'.repeat(101))).toThrow(ValidationError);
        });
    });

    describe('validateHost', () => {
        it('should accept valid hosts', () => {
            expect(() => validateHost('localhost')).not.toThrow();
            expect(() => validateHost('127.0.0.1')).not.toThrow();
            expect(() => validateHost('redis.example.com')).not.toThrow();
        });

        it('should reject invalid hosts', () => {
            expect(() => validateHost('')).toThrow(ValidationError);
            expect(() => validateHost('   ')).toThrow(ValidationError);
        });
    });

    describe('validateClusterNodes', () => {
        it('should accept valid cluster nodes', () => {
            const nodes = [
                { host: 'localhost', port: 7000 },
                { host: '127.0.0.1', port: 7001 },
            ];
            expect(() => validateClusterNodes(nodes)).not.toThrow();
        });

        it('should reject empty cluster nodes', () => {
            expect(() => validateClusterNodes([])).toThrow(ValidationError);
            expect(() => validateClusterNodes(undefined)).toThrow(ValidationError);
        });

        it('should reject invalid cluster nodes', () => {
            const nodes = [{ host: '', port: 7000 }];
            expect(() => validateClusterNodes(nodes)).toThrow(ValidationError);
        });
    });

    describe('validateConnectionConfig', () => {
        it('should accept valid standalone config', () => {
            const config = {
                name: 'Test Connection',
                host: 'localhost',
                port: 6379,
                database: 0,
                mode: ConnectionMode.STANDALONE,
            };
            expect(() => validateConnectionConfig(config)).not.toThrow();
        });

        it('should accept valid cluster config', () => {
            const config = {
                name: 'Test Cluster',
                host: 'localhost',
                port: 7000,
                database: 0,
                mode: ConnectionMode.CLUSTER,
                clusterNodes: [
                    { host: 'localhost', port: 7000 },
                    { host: 'localhost', port: 7001 },
                ],
            };
            expect(() => validateConnectionConfig(config)).not.toThrow();
        });

        it('should reject config with missing required fields', () => {
            expect(() => validateConnectionConfig({})).toThrow(ValidationError);
            expect(() =>
                validateConnectionConfig({ name: 'Test', host: 'localhost' })
            ).toThrow(ValidationError);
        });

        it('should reject cluster config without nodes', () => {
            const config = {
                name: 'Test Cluster',
                host: 'localhost',
                port: 7000,
                database: 0,
                mode: ConnectionMode.CLUSTER,
            };
            expect(() => validateConnectionConfig(config)).toThrow(ValidationError);
        });

        it('should allow partial validation for updates', () => {
            const config = { name: 'Updated Name' };
            expect(() => validateConnectionConfig(config, true)).not.toThrow();
        });
    });
});
