import pandas as pd
import numpy as np
import os

os.makedirs('data/uploads', exist_ok=True)

np.random.seed(42)
n_samples = 10000
n_benign = 6000
benign = {
    'flow_duration': np.random.exponential(10, n_benign),
    'packet_count': np.random.poisson(50, n_benign),
    'byte_count': np.random.poisson(5000, n_benign),
    'flow_bytes_per_second': np.random.exponential(5000, n_benign),
    'flow_packets_per_second': np.random.exponential(50, n_benign),
    'packet_length_mean': np.random.normal(100, 20, n_benign),
    'packet_length_std': np.random.exponential(50, n_benign),
    'source_port': np.random.randint(1024, 65535, n_benign),
    'destination_port': np.random.choice([80, 443, 22, 53, 3306], n_benign),
    'protocol': np.random.choice(['TCP', 'UDP'], n_benign, p=[0.8, 0.2]),
    'label': ['Benign'] * n_benign,
}
n_dos = 1500
dos = {
    'flow_duration': np.random.exponential(0.5, n_dos),
    'packet_count': np.random.poisson(500, n_dos),
    'byte_count': np.random.poisson(50000, n_dos),
    'flow_bytes_per_second': np.random.exponential(100000, n_dos),
    'flow_packets_per_second': np.random.exponential(1000, n_dos),
    'packet_length_mean': np.random.normal(80, 10, n_dos),
    'packet_length_std': np.random.exponential(20, n_dos),
    'source_port': np.random.randint(1024, 65535, n_dos),
    'destination_port': np.random.choice([80, 443], n_dos),
    'protocol': ['TCP'] * n_dos,
    'label': ['DoS'] * n_dos,
}
n_scan = 1000
scan = {
    'flow_duration': np.random.exponential(0.1, n_scan),
    'packet_count': np.random.poisson(5, n_scan),
    'byte_count': np.random.poisson(500, n_scan),
    'flow_bytes_per_second': np.random.exponential(5000, n_scan),
    'flow_packets_per_second': np.random.exponential(50, n_scan),
    'packet_length_mean': np.random.normal(60, 5, n_scan),
    'packet_length_std': np.random.exponential(10, n_scan),
    'source_port': np.random.randint(1024, 65535, n_scan),
    'destination_port': np.random.randint(1, 65535, n_scan),
    'protocol': np.random.choice(['TCP', 'UDP'], n_scan),
    'label': ['PortScan'] * n_scan,
}
n_ddos = 1000
ddos = {
    'flow_duration': np.random.exponential(0.05, n_ddos),
    'packet_count': np.random.poisson(1000, n_ddos),
    'byte_count': np.random.poisson(100000, n_ddos),
    'flow_bytes_per_second': np.random.exponential(2000000, n_ddos),
    'flow_packets_per_second': np.random.exponential(20000, n_ddos),
    'packet_length_mean': np.random.normal(50, 5, n_ddos),
    'packet_length_std': np.random.exponential(5, n_ddos),
    'source_port': np.random.randint(1024, 65535, n_ddos),
    'destination_port': np.random.choice([80, 443], n_ddos),
    'protocol': ['TCP'] * n_ddos,
    'label': ['DDoS'] * n_ddos,
}
all_data = {}
for key in benign.keys():
    all_data[key] = np.concatenate([benign[key], dos[key], scan[key], ddos[key]])
df = pd.DataFrame(all_data)
df = df.sample(frac=1, random_state=42).reset_index(drop=True)
df.to_csv('data/uploads/cicids2017.csv', index=False)
print(f'Created cicids2017.csv: {len(df)} rows')
df_unsw = df.sample(n=8000, random_state=123).reset_index(drop=True)
df_unsw.to_csv('data/uploads/unsw_nb15.csv', index=False)
print(f'Created unsw_nb15.csv: {len(df_unsw)} rows')
df_custom = df.sample(n=5000, random_state=456).reset_index(drop=True)
df_custom.to_csv('data/uploads/custom_training.csv', index=False)
print(f'Created custom_training.csv: {len(df_custom)} rows')
df_test = df.sample(n=2000, random_state=789).reset_index(drop=True)
df_test.to_csv('data/uploads/test_flows.csv', index=False)
print(f'Created test_flows.csv: {len(df_test)} rows')