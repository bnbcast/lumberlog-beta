import os, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
def main():
    listf = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'anchors', 'hq_list.txt')
    outcsv = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'anchors', 'hq_mae.csv')
    jobs = [l.strip() for l in open(listf) if l.strip()]
    print(f'hq jobs={len(jobs)}', flush=True)
    from hq_trace import main as hq_main
    rows = hq_main(jobs)
    import csv
    with open(outcsv, 'w', newline='') as fh:
        w = csv.writer(fh); w.writerow(['anchor', 'frame', 'mae_half', 'status']); w.writerows(rows)

if __name__ == '__main__':
    main()
